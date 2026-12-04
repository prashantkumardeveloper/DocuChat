import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireApiUser } from "@/lib/api/auth-guard";
import {
  BookmarkModel,
  ConversationModel,
  DocumentChunkModel,
  DocumentModel,
  MessageModel,
} from "@/models";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const userId = new mongoose.Types.ObjectId(auth.user.id);

    const [
      totalDocuments,
      readyDocuments,
      processingDocuments,
      failedDocuments,
      totalQuestions,
      totalChunks,
      totalBookmarks,
      recentDocuments,
      recentConversations,
    ] = await Promise.all([
      DocumentModel.countDocuments({ userId }),
      DocumentModel.countDocuments({ userId, status: "ready" }),
      DocumentModel.countDocuments({ userId, status: { $in: ["uploading", "processing"] } }),
      DocumentModel.countDocuments({ userId, status: "failed" }),
      MessageModel.countDocuments({ userId, role: "user" }),
      DocumentChunkModel.countDocuments({ userId }),
      BookmarkModel.countDocuments({ userId }),
      DocumentModel.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      ConversationModel.find({ userId })
        .sort({ lastMessageAt: -1 })
        .limit(5)
        .populate("documentIds", "title fileName")
        .lean(),
    ]);

    return NextResponse.json({
      stats: {
        totalDocuments,
        readyDocuments,
        processingDocuments,
        failedDocuments,
        totalQuestions,
        totalChunks,
        totalBookmarks,
      },
      recentDocuments: recentDocuments.map((doc) => ({
        id: doc._id.toString(),
        title: doc.title,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        pageCount: doc.pageCount,
        chunkCount: doc.chunkCount,
        status: doc.status,
        category: doc.category,
        createdAt: doc.createdAt.toISOString(),
      })),
      recentConversations: recentConversations.map((conv) => ({
        id: conv._id.toString(),
        title: conv.title,
        messageCount: conv.messageCount,
        lastMessageAt: conv.lastMessageAt.toISOString(),
        documents: Array.isArray(conv.documentIds)
          ? conv.documentIds.map((d: unknown) => {
              const docObj = d as { _id?: { toString(): string }; title?: string };
              return {
                id: docObj._id?.toString() ?? "",
                title: docObj.title ?? "Document",
              };
            })
          : [],
      })),
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard summary." },
      { status: 500 }
    );
  }
}
