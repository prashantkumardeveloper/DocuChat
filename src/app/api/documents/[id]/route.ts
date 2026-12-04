import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import { deletePdfFromStorage } from "@/lib/storage";
import { updateDocumentSchema } from "@/lib/validation/schemas";
import {
  ConversationModel,
  DocumentChunkModel,
  DocumentModel,
} from "@/models";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  await connectToDatabase();
  const doc = await DocumentModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(auth.user.id),
  }).lean();

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  return NextResponse.json({
    document: {
      id: doc._id.toString(),
      title: doc.title,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      fileSize: doc.fileSize,
      category: doc.category,
      tags: doc.tags,
      pageCount: doc.pageCount,
      chunkCount: doc.chunkCount,
      status: doc.status,
      errorMessage: doc.errorMessage,
      excerpt: doc.excerpt,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const docObjectId = new mongoose.Types.ObjectId(id);
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);

    const updated = await DocumentModel.findOneAndUpdate(
      { _id: docObjectId, userId: userObjectId },
      { $set: parsed.data },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    if (parsed.data.title) {
      await DocumentChunkModel.updateMany(
        { documentId: docObjectId, userId: userObjectId },
        { $set: { documentTitle: parsed.data.title } }
      );
    }

    return NextResponse.json({
      document: {
        id: updated._id.toString(),
        title: updated.title,
        category: updated.category,
        tags: updated.tags,
      },
    });
  } catch (error) {
    console.error("Update document error:", error);
    return NextResponse.json(
      { error: "Failed to update document." },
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
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const docObjectId = new mongoose.Types.ObjectId(id);
    const userObjectId = new mongoose.Types.ObjectId(auth.user.id);

    const doc = await DocumentModel.findOne({
      _id: docObjectId,
      userId: userObjectId,
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    await Promise.all([
      DocumentChunkModel.deleteMany({
        documentId: docObjectId,
        userId: userObjectId,
      }),
      ConversationModel.updateMany(
        { userId: userObjectId },
        { $pull: { documentIds: docObjectId } }
      ),
      deletePdfFromStorage({
        provider: doc.storageProvider,
        storageKey: doc.storageKey,
      }),
      doc.deleteOne(),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete document error:", error);
    return NextResponse.json(
      { error: "Failed to delete document." },
      { status: 500 }
    );
  }
}
