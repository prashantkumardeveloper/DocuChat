import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { connectToDatabase, resetDatabaseCacheForTests } from "@/lib/db/mongodb";
import {
  deletePdfFromStorage,
  readPdfFromStorage,
  uploadPdfToStorage,
} from "@/lib/storage";
import { ingestPdfDocument } from "@/lib/rag/pipeline";
import { retrieveRelevantChunks } from "@/lib/rag/vector-search";
import type { EmbeddingProvider } from "@/lib/rag/embeddings";
import { DocumentChunkModel, DocumentModel, UserModel } from "@/models";

let mongoServer: MongoMemoryServer;

/**
 * Deterministic bag-of-keywords embedding provider for offline integration
 * testing of the real MongoDB + PDF + LangChain + cosine-search pipeline.
 */
class DeterministicTestEmbeddingProvider implements EmbeddingProvider {
  public readonly modelName = "test-embedding-3d";

  private vectorize(text: string): number[] {
    const lower = text.toLowerCase();
    return [
      lower.includes("revenue") || lower.includes("margin") ? 1 : 0.05,
      lower.includes("security") || lower.includes("encryption") ? 1 : 0.05,
      lower.includes("kubernetes") || lower.includes("deployment") ? 1 : 0.05,
    ];
  }

  async embedQuery(text: string): Promise<number[]> {
    return this.vectorize(text);
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.vectorize(t));
  }
}

async function createMultiPagePdf(pages: string[]): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const content of pages) {
    const page = pdfDoc.addPage([600, 800]);
    page.drawText(content, { x: 40, y: 720, size: 12, font });
  }

  return Buffer.from(await pdfDoc.save());
}

describe("MongoDB, GridFS Storage, and RAG Pipeline Integration", () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongoServer.getUri();
    process.env.MONGODB_DB_NAME = "docuchat_integration_test";
    process.env.STORAGE_PROVIDER = "gridfs";
    process.env.USE_ATLAS_VECTOR_SEARCH = "false";
    resetDatabaseCacheForTests();
    await connectToDatabase();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("ingests a real PDF, stores in GridFS, indexes chunks, and enforces user isolation", async () => {
    const userA = await UserModel.create({
      name: "User Alpha",
      email: "alpha@test.dev",
      passwordHash: "hashA",
    });
    const userB = await UserModel.create({
      name: "User Beta",
      email: "beta@test.dev",
      passwordHash: "hashB",
    });

    const pdfBuffer = await createMultiPagePdf([
      "Page 1 covers annual revenue growth and operating margin improvements.",
      "Page 2 covers zero-trust security controls and AES encryption at rest.",
    ]);

    const stored = await uploadPdfToStorage({
      buffer: pdfBuffer,
      fileName: "annual-report.pdf",
      userId: userA._id.toString(),
      mimeType: "application/pdf",
    });

    expect(stored.provider).toBe("gridfs");
    const roundTrip = await readPdfFromStorage(stored);
    expect(roundTrip.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const docRecord = await DocumentModel.create({
      userId: userA._id,
      title: "Annual Report",
      fileName: "annual-report.pdf",
      mimeType: "application/pdf",
      fileSize: pdfBuffer.length,
      storageProvider: stored.provider,
      storageKey: stored.storageKey,
      status: "processing",
    });

    const embedder = new DeterministicTestEmbeddingProvider();
    const ingestResult = await ingestPdfDocument({
      documentId: docRecord._id.toString(),
      userId: userA._id.toString(),
      documentTitle: "Annual Report",
      pdfBuffer,
      embeddingProvider: embedder,
    });

    expect(ingestResult.pageCount).toBe(2);
    expect(ingestResult.chunkCount).toBeGreaterThanOrEqual(2);

    const updatedDoc = await DocumentModel.findById(docRecord._id).lean();
    expect(updatedDoc?.status).toBe("ready");

    const securityQueryVec = await embedder.embedQuery(
      "Tell me about encryption and security"
    );

    const userAHits = await retrieveRelevantChunks({
      userId: userA._id.toString(),
      documentIds: [docRecord._id.toString()],
      queryEmbedding: securityQueryVec,
      topK: 3,
      minSimilarity: 0.3,
    });

    expect(userAHits.length).toBeGreaterThan(0);
    expect(userAHits[0].pageNumber).toBe(2);
    expect(userAHits[0].content).toContain("AES encryption");

    // Verify User B cannot retrieve User A's document chunks
    const userBHits = await retrieveRelevantChunks({
      userId: userB._id.toString(),
      documentIds: [docRecord._id.toString()],
      queryEmbedding: securityQueryVec,
      topK: 3,
      minSimilarity: 0.3,
    });
    expect(userBHits).toHaveLength(0);

    // Cleanup storage and chunks
    await deletePdfFromStorage(stored);
    await DocumentChunkModel.deleteMany({ documentId: docRecord._id });
  });
});
