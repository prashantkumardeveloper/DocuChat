import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { getEnv } from "@/lib/env";
import type { ExtractedPage } from "@/lib/rag/pdf-parser";

export interface DocumentChunkInput {
  pageNumber: number;
  chunkIndex: number;
  content: string;
  tokenEstimate: number;
}

/**
 * Splits cleaned per-page text into overlapping semantic chunks using
 * LangChain's RecursiveCharacterTextSplitter while preserving page provenance.
 */
export async function chunkDocumentPages(
  pages: ExtractedPage[],
  options?: { chunkSize?: number; chunkOverlap?: number }
): Promise<DocumentChunkInput[]> {
  const env = getEnv();
  const chunkSize = options?.chunkSize ?? env.ragChunkSize;
  const chunkOverlap = options?.chunkOverlap ?? env.ragChunkOverlap;

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: ["\n\n", "\n", ". ", "? ", "! ", "; ", ", ", " ", ""],
  });

  const chunks: DocumentChunkInput[] = [];
  let runningIndex = 0;

  for (const page of pages) {
    const pageChunks = await splitter.splitText(page.text);
    for (const content of pageChunks) {
      const normalized = content.trim();
      if (!normalized) continue;
      chunks.push({
        pageNumber: page.pageNumber,
        chunkIndex: runningIndex++,
        content: normalized,
        tokenEstimate: Math.ceil(normalized.length / 4),
      });
    }
  }

  return chunks;
}
