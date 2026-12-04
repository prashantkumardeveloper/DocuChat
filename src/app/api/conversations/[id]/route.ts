import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import {
  BookmarkModel,
  ConversationModel,
  DocumentModel,
  MessageModel,
} from "@/models";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const convObjectId = new mongoose.Types.ObjectId(id);
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);

    const conversation = await ConversationModel.findOne({
      _id: convObjectId,
      userId: userObjectId,
    })
      .populate("documentIds", "title fileName status pageCount chunkCount")
      .lean();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const [messages, bookmarks] = await Promise.all([
      MessageModel.find({
        conversationId: convObjectId,
        userId: userObjectId,
      })
        .sort({ createdAt: 1 })
        .lean(),
      BookmarkModel.find({
        conversationId: convObjectId,
        userId: userObjectId,
      })
        .select("messageId")
        .lean(),
    ]);

    const bookmarkedIds = new Set(bookmarks.map((b) => b.messageId.toString()));

    return NextResponse.json({
      conversation: {
        id: conversation._id.toString(),
        title: conversation.title,
        messageCount: conversation.messageCount,
        lastMessageAt: conversation.lastMessageAt.toISOString(),
        documents: Array.isArray(conversation.documentIds)
          ? conversation.documentIds.map((d: unknown) => {
              const docObj = d as {
                _id?: { toString(): string };
                title?: string;
                fileName?: string;
                status?: string;
                pageCount?: number;
                chunkCount?: number;
              };
              return {
                id: docObj._id?.toString() ?? "",
                title: docObj.title ?? "Document",
                fileName: docObj.fileName ?? "",
                status: docObj.status ?? "ready",
                pageCount: docObj.pageCount ?? 0,
                chunkCount: docObj.chunkCount ?? 0,
              };
            })
          : [],
      },
      messages: messages.map((msg) => ({
        id: msg._id.toString(),
        role: msg.role,
        content: msg.content,
        citations: msg.citations ?? [],
        isGrounded: msg.isGrounded,
        isBookmarked: bookmarkedIds.has(msg._id.toString()),
        createdAt: msg.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Get conversation error:", error);
    return NextResponse.json(
      { error: "Failed to load conversation." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectToDatabase();
    const convObjectId = new mongoose.Types.ObjectId(id);
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);

    const update: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim()) {
      update.title = body.title.trim().slice(0, 140);
    }

    if (Array.isArray(body.documentIds)) {
      const validIds = body.documentIds
        .filter((d: unknown): d is string => typeof d === "string" && isValidObjectId(d))
        .map((d: string) => new mongoose.Types.ObjectId(d));
      const owned = await DocumentModel.find({
        _id: { $in: validIds },
        userId: userObjectId,
      })
        .select("_id")
        .lean();
      update.documentIds = owned.map((d) => d._id);
    }

    const updated = await ConversationModel.findOneAndUpdate(
      { _id: convObjectId, userId: userObjectId },
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      conversation: {
        id: updated._id.toString(),
        title: updated.title,
        documentIds: updated.documentIds.map((d) => d.toString()),
      },
    });
  } catch (error) {
    console.error("Update conversation error:", error);
    return NextResponse.json(
      { error: "Failed to update conversation." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const convObjectId = new mongoose.Types.ObjectId(id);
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);

    const deleted = await ConversationModel.findOneAndDelete({
      _id: convObjectId,
      userId: userObjectId,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    await Promise.all([
      MessageModel.deleteMany({ conversationId: convObjectId, userId: userObjectId }),
      BookmarkModel.deleteMany({ conversationId: convObjectId, userId: userObjectId }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete conversation error:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation." },
      { status: 500 }
    );
  }
}
