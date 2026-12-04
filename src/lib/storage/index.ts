import { put, del } from "@vercel/blob";
import mongoose from "mongoose";
import { Readable } from "stream";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getEnv } from "@/lib/env";
import type { StorageProviderType } from "@/models";

export interface StoredFileResult {
  provider: StorageProviderType;
  storageKey: string;
}

function getGridFsBucket(): mongoose.mongo.GridFSBucket {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not established for GridFS storage.");
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: "docuchat_pdfs" });
}

/**
 * Uploads a PDF buffer using Vercel Blob (when configured) or MongoDB GridFS
 * so uploaded files never rely on ephemeral local filesystem paths.
 */
export async function uploadPdfToStorage(params: {
  buffer: Buffer;
  fileName: string;
  userId: string;
  mimeType: string;
}): Promise<StoredFileResult> {
  const { storageProvider, blobReadWriteToken } = getEnv();

  if (storageProvider === "vercel-blob" && blobReadWriteToken) {
    const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const pathname = `docuchat/${params.userId}/${Date.now()}-${safeName}`;
    const blob = await put(pathname, params.buffer, {
      access: "public",
      contentType: params.mimeType,
      token: blobReadWriteToken,
      addRandomSuffix: true,
    });

    return {
      provider: "vercel-blob",
      storageKey: blob.url,
    };
  }

  await connectToDatabase();
  const bucket = getGridFsBucket();

  const fileId = await new Promise<string>((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(params.fileName, {
      metadata: {
        userId: params.userId,
        mimeType: params.mimeType,
        uploadedAt: new Date().toISOString(),
      },
    });

    Readable.from(params.buffer)
      .pipe(uploadStream)
      .on("error", reject)
      .on("finish", () => resolve(uploadStream.id.toString()));
  });

  return {
    provider: "gridfs",
    storageKey: fileId,
  };
}

/**
 * Reads a stored PDF buffer back from Vercel Blob or MongoDB GridFS for
 * authenticated preview or reprocessing.
 */
export async function readPdfFromStorage(params: {
  provider: StorageProviderType;
  storageKey: string;
}): Promise<Buffer> {
  if (params.provider === "vercel-blob") {
    const response = await fetch(params.storageKey);
    if (!response.ok) {
      throw new Error(`Failed to fetch stored PDF (${response.status}).`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  await connectToDatabase();
  const bucket = getGridFsBucket();
  const objectId = new mongoose.Types.ObjectId(params.storageKey);

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    const downloadStream = bucket.openDownloadStream(objectId);
    downloadStream.on("data", (chunk: Buffer) => chunks.push(chunk));
    downloadStream.on("error", reject);
    downloadStream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

/**
 * Removes a stored PDF from Vercel Blob or MongoDB GridFS when a document is deleted.
 */
export async function deletePdfFromStorage(params: {
  provider: StorageProviderType;
  storageKey: string;
}): Promise<void> {
  const { blobReadWriteToken } = getEnv();

  if (params.provider === "vercel-blob") {
    if (!blobReadWriteToken) return;
    await del(params.storageKey, { token: blobReadWriteToken });
    return;
  }

  await connectToDatabase();
  const bucket = getGridFsBucket();
  try {
    const objectId = new mongoose.Types.ObjectId(params.storageKey);
    await bucket.delete(objectId);
  } catch {
    // Ignore already-deleted GridFS files during cleanup.
  }
}
