import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getEnv } from "@/lib/env";
import { DocumentChunkModel } from "@/models";

export interface RetrievedChunk {
  documentId: string;
  documentTitle: string;
  pageNumber: number;
  chunkIndex: number;
  content: string;
  score: number;
}

/**
 * Computes normalized cosine similarity between two embedding vectors.
 * Returns a score in [-1, 1], or 0 when dimensions mismatch or norm is zero.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dot / denominator;
}

/**
 * Ranks candidate chunks by cosine similarity against the query embedding and
 * filters results below minSimilarity.
 */
export function rankChunksBySimilarity(params: {
  chunks: Array<{
    documentId: { toString(): string } | string;
    documentTitle: string;
    pageNumber: number;
    chunkIndex: number;
    content: string;
    embedding: number[];
  }>;
  queryEmbedding: number[];
  topK: number;
  minSimilarity: number;
}): RetrievedChunk[] {
  const scored = params.chunks
    .map((chunk) => ({
      documentId:
        typeof chunk.documentId === "string"
          ? chunk.documentId
          : chunk.documentId.toString(),
      documentTitle: chunk.documentTitle,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      score: cosineSimilarity(params.queryEmbedding, chunk.embedding),
    }))
    .filter((item) => item.score >= params.minSimilarity)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, params.topK);
}

/**
 * Retrieves the top-K semantically relevant chunks for a user's selected
 * documents using MongoDB Atlas $vectorSearch when enabled, or exact cosine
 * similarity over stored chunk embeddings otherwise.
 */
export async function retrieveRelevantChunks(params: {
  userId: string;
  documentIds: string[];
  queryEmbedding: number[];
  topK?: number;
  minSimilarity?: number;
}): Promise<RetrievedChunk[]> {
  await connectToDatabase();
  const env = getEnv();
  const topK = params.topK ?? env.ragTopK;
  const minSimilarity = params.minSimilarity ?? env.ragMinSimilarity;

  const userObjectId = new mongoose.Types.ObjectId(params.userId);
  const docObjectIds = params.documentIds.map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  if (env.useAtlasVectorSearch) {
    try {
      const results = await DocumentChunkModel.aggregate<RetrievedChunk>([
        {
          $vectorSearch: {
            index: env.mongodbVectorIndex,
            path: "embedding",
            queryVector: params.queryEmbedding,
            numCandidates: Math.max(topK * 10, 60),
            limit: topK,
            filter: {
              userId: userObjectId,
              documentId: { $in: docObjectIds },
            },
          },
        },
        {
          $project: {
            _id: 0,
            documentId: { $toString: "$documentId" },
            documentTitle: 1,
            pageNumber: 1,
            chunkIndex: 1,
            content: 1,
            score: { $meta: "vectorSearchScore" },
          },
        },
      ]);

      return results.filter((item) => item.score >= minSimilarity);
    } catch (error) {
      console.warn(
        "Atlas $vectorSearch unavailable, falling back to exact cosine similarity:",
        error instanceof Error ? error.message : error
      );
    }
  }

  const candidateChunks = await DocumentChunkModel.find(
    {
      userId: userObjectId,
      documentId: { $in: docObjectIds },
    },
    {
      documentId: 1,
      documentTitle: 1,
      pageNumber: 1,
      chunkIndex: 1,
      content: 1,
      embedding: 1,
    }
  ).lean();

  return rankChunksBySimilarity({
    chunks: candidateChunks,
    queryEmbedding: params.queryEmbedding,
    topK,
    minSimilarity,
  });
}
