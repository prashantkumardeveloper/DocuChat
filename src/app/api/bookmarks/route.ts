import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import { createBookmarkSchema } from "@/lib/validation/schemas";
import { BookmarkModel, MessageModel } from "@/models";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const bookmarks = await BookmarkModel.find({
      userId: new mongoose.Types.ObjectId(auth.user.id),
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      bookmarks: bookmarks.map((b) => ({
        id: b._id.toString(),
        messageId: b.messageId.toString(),
        conversationId: b.conversationId.toString(),
        question: b.question,
        answer: b.answer,
        citations: b.citations ?? [],
        note: b.note,
        createdAt: b.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("List bookmarks error:", error);
    return NextResponse.json(
      { error: "Failed to load bookmarks." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const parsed = createBookmarkSchema.safeParse(body);
    if (!parsed.success || !isValidObjectId(parsed.data.messageId)) {
      return NextResponse.json(
        { error: "Valid messageId is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);
    const msgObjectId = new mongoose.Types.ObjectId(parsed.data.messageId);

    const assistantMessage = await MessageModel.findOne({
      _id: msgObjectId,
      userId: userObjectId,
      role: "assistant",
    }).lean();

    if (!assistantMessage) {
      return NextResponse.json(
        { error: "Assistant message not found." },
        { status: 404 }
      );
    }

    const existing = await BookmarkModel.findOne({
      userId: userObjectId,
      messageId: msgObjectId,
    }).lean();

    if (existing) {
      return NextResponse.json({
        bookmark: {
          id: existing._id.toString(),
          messageId: existing.messageId.toString(),
        },
        alreadyExists: true,
      });
    }

    const previousUserMessage = await MessageModel.findOne({
      conversationId: assistantMessage.conversationId,
      userId: userObjectId,
      role: "user",
      createdAt: { $lte: assistantMessage.createdAt },
    })
      .sort({ createdAt: -1 })
      .lean();

    const bookmark = await BookmarkModel.create({
      userId: userObjectId,
      messageId: assistantMessage._id,
      conversationId: assistantMessage.conversationId,
      question: previousUserMessage?.content ?? "Saved AI Insight",
      answer: assistantMessage.content,
      citations: assistantMessage.citations ?? [],
      note: parsed.data.note ?? "",
    });

    return NextResponse.json(
      {
        bookmark: {
          id: bookmark._id.toString(),
          messageId: bookmark.messageId.toString(),
          conversationId: bookmark.conversationId.toString(),
          question: bookmark.question,
          answer: bookmark.answer,
          citations: bookmark.citations,
          createdAt: bookmark.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create bookmark error:", error);
    return NextResponse.json(
      { error: "Failed to save bookmark." },
      { status: 500 }
    );
  }
}
