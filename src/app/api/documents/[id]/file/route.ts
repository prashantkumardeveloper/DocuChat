import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { isValidObjectId, requireApiUser } from "@/lib/api/auth-guard";
import { readPdfFromStorage } from "@/lib/storage";
import { DocumentModel } from "@/models";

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

  try {
    await connectToDatabase();
    const doc = await DocumentModel.findOne({
      _id: new mongoose.Types.ObjectId(id),
      userId: new mongoose.Types.ObjectId(auth.user.id),
    }).lean();

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const pdfBuffer = await readPdfFromStorage({
      provider: doc.storageProvider,
      storageKey: doc.storageKey,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Preview PDF error:", error);
    return NextResponse.json(
      { error: "Unable to load PDF preview." },
      { status: 500 }
    );
  }
}
