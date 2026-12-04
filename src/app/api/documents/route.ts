import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { requireApiUser } from "@/lib/api/auth-guard";
import { getEnv } from "@/lib/env";
import { uploadPdfToStorage } from "@/lib/storage";
import { ingestPdfDocument } from "@/lib/rag/pipeline";
import { sanitizeTitleFromFilename } from "@/lib/utils";
import { DocumentModel } from "@/models";

function hasPdfMagicHeader(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("q") ?? "").trim();
    const category = (searchParams.get("category") ?? "").trim();
    const status = (searchParams.get("status") ?? "").trim();

    const filter: Record<string, unknown> = {
      userId: new mongoose.Types.ObjectId(auth.user.id),
    };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { fileName: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } },
      ];
    }

    if (category && category !== "All") {
      filter.category = category;
    }

    if (status && status !== "All") {
      filter.status = status;
    }

    const documents = await DocumentModel.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      documents: documents.map((doc) => ({
        id: doc._id.toString(),
        title: doc.title,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        fileSize: doc.fileSize,
        storageProvider: doc.storageProvider,
        category: doc.category,
        tags: doc.tags,
        pageCount: doc.pageCount,
        chunkCount: doc.chunkCount,
        status: doc.status,
        errorMessage: doc.errorMessage,
        excerpt: doc.excerpt,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("List documents error:", error);
    return NextResponse.json(
      { error: "Failed to fetch documents." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.response) return auth.response;

  try {
    const formData = await request.formData();
    const entries = formData.getAll("files");
    const single = formData.get("file");
    const files = [
      ...entries.filter((item): item is File => item instanceof File),
      ...(single instanceof File ? [single] : []),
    ];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one PDF file to upload." },
        { status: 400 }
      );
    }

    const env = getEnv();
    if (files.length > env.maxFilesPerUpload) {
      return NextResponse.json(
        {
          error: `You can upload up to ${env.maxFilesPerUpload} PDF files at once.`,
        },
        { status: 400 }
      );
    }

    const category = String(formData.get("category") ?? "General").trim() || "General";
    const rawTags = String(formData.get("tags") ?? "");
    const tags = rawTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    const maxBytes = env.maxPdfSizeMb * 1024 * 1024;
    await connectToDatabase();

    const results: Array<{
      fileName: string;
      status: "ready" | "failed";
      document?: Record<string, unknown>;
      error?: string;
    }> = [];

    for (const file of files) {
      const isPdfExtension = file.name.toLowerCase().endsWith(".pdf");
      const isPdfMime =
        file.type === "application/pdf" || file.type === "" || isPdfExtension;

      if (!isPdfExtension && !isPdfMime) {
        results.push({
          fileName: file.name,
          status: "failed",
          error: "Only PDF (.pdf) documents are supported.",
        });
        continue;
      }

      if (file.size === 0 || file.size > maxBytes) {
        results.push({
          fileName: file.name,
          status: "failed",
          error:
            file.size === 0
              ? "The selected PDF file is empty."
              : `File exceeds the ${env.maxPdfSizeMb} MB size limit.`,
        });
        continue;
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (!hasPdfMagicHeader(buffer)) {
        results.push({
          fileName: file.name,
          status: "failed",
          error: "Invalid PDF signature. Please upload a valid PDF file.",
        });
        continue;
      }

      const stored = await uploadPdfToStorage({
        buffer,
        fileName: file.name,
        userId: auth.user.id,
        mimeType: "application/pdf",
      });

      const title = sanitizeTitleFromFilename(file.name) || file.name;
      const docRecord = await DocumentModel.create({
        userId: new mongoose.Types.ObjectId(auth.user.id),
        title,
        fileName: file.name,
        mimeType: "application/pdf",
        fileSize: file.size,
        storageProvider: stored.provider,
        storageKey: stored.storageKey,
        category,
        tags,
        status: "processing",
      });

      try {
        const processed = await ingestPdfDocument({
          documentId: docRecord._id.toString(),
          userId: auth.user.id,
          documentTitle: title,
          pdfBuffer: buffer,
        });

        results.push({
          fileName: file.name,
          status: "ready",
          document: {
            id: docRecord._id.toString(),
            title,
            fileName: file.name,
            fileSize: file.size,
            category,
            tags,
            pageCount: processed.pageCount,
            chunkCount: processed.chunkCount,
            status: "ready",
            excerpt: processed.excerpt,
            createdAt: docRecord.createdAt.toISOString(),
          },
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "PDF indexing failed.";
        results.push({
          fileName: file.name,
          status: "failed",
          document: {
            id: docRecord._id.toString(),
            title,
            fileName: file.name,
            fileSize: file.size,
            status: "failed",
            errorMessage: message,
          },
          error: message,
        });
      }
    }

    const readyCount = results.filter((r) => r.status === "ready").length;
    const statusCode = readyCount > 0 ? 201 : 422;

    return NextResponse.json(
      {
        results,
        uploadedCount: readyCount,
        failedCount: results.length - readyCount,
      },
      { status: statusCode }
    );
  } catch (error) {
    console.error("Upload documents error:", error);
    return NextResponse.json(
      { error: "Failed to process uploaded PDF files." },
      { status: 500 }
    );
  }
}
