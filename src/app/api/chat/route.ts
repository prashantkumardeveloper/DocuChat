import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { createEmbeddingProvider } from "@/lib/rag/embeddings";
import { retrieveRelevantChunks } from "@/lib/rag/vector-search";
import {
  buildCitationsFromChunks,
  NO_CONTEXT_FALLBACK_MESSAGE,
  streamGroundedAnswer,
} from "@/lib/rag/generator";
import { ConversationModel, DocumentModel, MessageModel } from "@/models";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid chat request." },
        { status: 400 }
      );
    }

    const validDocIds = parsed.data.documentIds.filter(isValidObjectId);
    if (validDocIds.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one valid ready document." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);
    const docObjectIds = validDocIds.map((id) => new mongoose.Types.ObjectId(id));

    const ownedReadyDocs = await DocumentModel.find({
      _id: { $in: docObjectIds },
      userId: userObjectId,
      status: "ready",
    }).lean();

    if (ownedReadyDocs.length === 0) {
      return NextResponse.json(
        {
          error:
            "No ready documents found for your selection. Ensure PDFs finished indexing.",
        },
        { status: 400 }
      );
    }

    let conversation = parsed.data.conversationId && isValidObjectId(parsed.data.conversationId)
      ? await ConversationModel.findOne({
          _id: new mongoose.Types.ObjectId(parsed.data.conversationId),
          userId: userObjectId,
        })
      : null;

    if (!conversation) {
      const titleFromQuestion = parsed.data.question.slice(0, 72);
      conversation = await ConversationModel.create({
        userId: userObjectId,
        title: titleFromQuestion,
        documentIds: ownedReadyDocs.map((d) => d._id),
        messageCount: 0,
        lastMessageAt: new Date(),
      });
    } else {
      conversation.documentIds = ownedReadyDocs.map((d) => d._id);
      await conversation.save();
    }

    const priorMessages = await MessageModel.find({
      conversationId: conversation._id,
      userId: userObjectId,
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    const history = priorMessages.reverse().map((m) => ({
      role: m.role,
      content: m.content,
    }));

    await MessageModel.create({
      conversationId: conversation._id,
      userId: userObjectId,
      role: "user",
      content: parsed.data.question,
      citations: [],
      isGrounded: true,
    });

    const embedder = createEmbeddingProvider();
    const queryEmbedding = await embedder.embedQuery(parsed.data.question);

    const retrievedChunks = await retrieveRelevantChunks({
      userId: auth.user.id,
      documentIds: ownedReadyDocs.map((d) => d._id.toString()),
      queryEmbedding,
      topK: auth.user.preferences.ragTopK,
      minSimilarity: auth.user.preferences.ragMinSimilarity,
    });

    const citations = buildCitationsFromChunks(retrievedChunks);
    const isGrounded = retrievedChunks.length > 0;
    const convId = conversation._id.toString();

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        };

        try {
          sendEvent({
            type: "meta",
            conversationId: convId,
            citations,
            isGrounded,
          });

          let fullAnswer = "";

          if (!isGrounded) {
            fullAnswer = NO_CONTEXT_FALLBACK_MESSAGE;
            sendEvent({ type: "token", text: fullAnswer });
          } else {
            const answerStream = await streamGroundedAnswer({
              question: parsed.data.question,
              chunks: retrievedChunks,
              history,
              responseStyle: auth.user.preferences.responseStyle,
            });

            for await (const chunkText of answerStream) {
              fullAnswer += chunkText;
              sendEvent({ type: "token", text: chunkText });
            }

            if (!fullAnswer.trim()) {
              fullAnswer = NO_CONTEXT_FALLBACK_MESSAGE;
              sendEvent({ type: "token", text: fullAnswer });
            }
          }

          const assistantMsg = await MessageModel.create({
            conversationId: conversation._id,
            userId: userObjectId,
            role: "assistant",
            content: fullAnswer,
            citations,
            isGrounded,
          });

          await ConversationModel.findByIdAndUpdate(conversation._id, {
            $inc: { messageCount: 2 },
            $set: { lastMessageAt: new Date() },
          });

          sendEvent({
            type: "done",
            conversationId: convId,
            messageId: assistantMsg._id.toString(),
            citations,
            isGrounded,
          });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Failed to generate AI response.";
          sendEvent({ type: "error", error: message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    console.error("Chat error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to process chat request.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
