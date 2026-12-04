import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import { createConversationSchema } from "@/lib/validation/schemas";
import { ConversationModel, DocumentModel } from "@/models";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const conversations = await ConversationModel.find({
      userId: new mongoose.Types.ObjectId(auth.user.id),
    })
      .sort({ lastMessageAt: -1 })
      .populate("documentIds", "title fileName status pageCount")
      .lean();

    return NextResponse.json({
      conversations: conversations.map((conv) => ({
        id: conv._id.toString(),
        title: conv.title,
        messageCount: conv.messageCount,
        lastMessageAt: conv.lastMessageAt.toISOString(),
        createdAt: conv.createdAt.toISOString(),
        documents: Array.isArray(conv.documentIds)
          ? conv.documentIds.map((d: unknown) => {
              const docObj = d as {
                _id?: { toString(): string };
                title?: string;
                fileName?: string;
                status?: string;
                pageCount?: number;
              };
              return {
                id: docObj._id?.toString() ?? "",
                title: docObj.title ?? "Document",
                fileName: docObj.fileName ?? "",
                status: docObj.status ?? "ready",
                pageCount: docObj.pageCount ?? 0,
              };
            })
          : [],
      })),
    });
  } catch (error) {
    console.error("List conversations error:", error);
    return NextResponse.json(
      { error: "Failed to load conversations." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createConversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid conversation payload." },
        { status: 400 }
      );
    }

    const validIds = parsed.data.documentIds.filter(isValidObjectId);
    await connectToDatabase();

    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);
    const ownedDocs =
      validIds.length > 0
        ? await DocumentModel.find({
            _id: { $in: validIds.map((id) => new mongoose.Types.ObjectId(id)) },
            userId: userObjectId,
          }).lean()
        : [];

    const defaultTitle =
      parsed.data.title ||
      (ownedDocs.length === 1
        ? `Chat: ${ownedDocs[0].title}`
        : ownedDocs.length > 1
          ? `Multi-Doc Chat (${ownedDocs.length} PDFs)`
          : "New Conversation");

    const conversation = await ConversationModel.create({
      userId: userObjectId,
      title: defaultTitle.slice(0, 140),
      documentIds: ownedDocs.map((d) => d._id),
      messageCount: 0,
      lastMessageAt: new Date(),
    });

    return NextResponse.json(
      {
        conversation: {
          id: conversation._id.toString(),
          title: conversation.title,
          documentIds: ownedDocs.map((d) => d._id.toString()),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create conversation error:", error);
    return NextResponse.json(
      { error: "Failed to create conversation." },
      { status: 500 }
    );
  }
}
