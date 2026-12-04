import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel, DocumentChunkModel } from "@/models";
import { parsePdfBuffer } from "@/lib/rag/pdf-parser";
import { chunkDocumentPages } from "@/lib/rag/chunker";
import {
  createEmbeddingProvider,
  type EmbeddingProvider,
} from "@/lib/rag/embeddings";

export interface ProcessDocumentResult {
  documentId: string;
  pageCount: number;
  chunkCount: number;
  excerpt: string;
}

/**
 * Runs the full document ingestion RAG pipeline:
 * 1. Extract & clean text per page from PDF buffer
 * 2. Split pages into overlapping chunks with LangChain
 * 3. Generate vector embeddings with Gemini
 * 4. Persist DocumentChunks and mark Document status as "ready"
 */
export async function ingestPdfDocument(params: {
  documentId: string;
  userId: string;
  documentTitle: string;
  pdfBuffer: Buffer;
  embeddingProvider?: EmbeddingProvider;
}): Promise<ProcessDocumentResult> {
  await connectToDatabase();
  const docObjectId = new mongoose.Types.ObjectId(params.documentId);
  const userObjectId = new mongoose.Types.ObjectId(params.userId);

  try {
    const parsed = await parsePdfBuffer(params.pdfBuffer);
    const chunks = await chunkDocumentPages(parsed.pages);

    if (chunks.length === 0) {
      throw new Error("PDF text could not be segmented into searchable chunks.");
    }

    const embedder = params.embeddingProvider ?? createEmbeddingProvider();
    const vectors = await embedder.embedTexts(chunks.map((c) => c.content));

    await DocumentChunkModel.deleteMany({ documentId: docObjectId });

    const chunkDocs = chunks.map((chunk, idx) => ({
      documentId: docObjectId,
      userId: userObjectId,
      documentTitle: params.documentTitle,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      tokenEstimate: chunk.tokenEstimate,
      embedding: vectors[idx],
      embeddingModel: embedder.modelName,
    }));

    await DocumentChunkModel.insertMany(chunkDocs);

    await DocumentModel.findByIdAndUpdate(docObjectId, {
      status: "ready",
      pageCount: parsed.totalPages,
      chunkCount: chunkDocs.length,
      excerpt: parsed.excerpt,
      errorMessage: undefined,
    });

    return {
      documentId: params.documentId,
      pageCount: parsed.totalPages,
      chunkCount: chunkDocs.length,
      excerpt: parsed.excerpt,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process PDF document.";
    await DocumentModel.findByIdAndUpdate(docObjectId, {
      status: "failed",
      errorMessage: message,
    });
    throw error;
  }
}
