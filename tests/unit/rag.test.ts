import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { cleanExtractedText, parsePdfBuffer } from "@/lib/rag/pdf-parser";
import { chunkDocumentPages } from "@/lib/rag/chunker";
import { cosineSimilarity, rankChunksBySimilarity } from "@/lib/rag/vector-search";
import {
  buildCitationsFromChunks,
  buildGroundedPrompt,
} from "@/lib/rag/generator";

async function createSamplePdfBuffer(pagesText: string[]): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const text of pagesText) {
    const page = pdfDoc.addPage([600, 800]);
    page.drawText(text, { x: 50, y: 700, size: 12, font });
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

describe("PDF parsing and text cleaning", () => {
  it("cleans hyphenated breaks, null bytes, and excessive whitespace", () => {
    const raw = "Inter-\nnational\u0000   research   report\r\n\r\n\r\nNext paragraph.";
    expect(cleanExtractedText(raw)).toBe(
      "International research report\n\nNext paragraph."
    );
  });

  it("extracts per-page text from a multi-page PDF buffer", async () => {
    const buffer = await createSamplePdfBuffer([
      "DocuChat quarterly revenue grew 34 percent in Q4.",
      "Vector embeddings are stored in MongoDB Atlas with cosine similarity.",
    ]);

    const parsed = await parsePdfBuffer(buffer);
    expect(parsed.totalPages).toBe(2);
    expect(parsed.pages).toHaveLength(2);
    expect(parsed.pages[0].pageNumber).toBe(1);
    expect(parsed.pages[0].text).toContain("quarterly revenue grew 34 percent");
    expect(parsed.pages[1].pageNumber).toBe(2);
    expect(parsed.pages[1].text).toContain("MongoDB Atlas");
  });

  it("throws a clear error on empty or corrupted PDFs", async () => {
    await expect(parsePdfBuffer(Buffer.from([]))).rejects.toThrow(/empty/i);
    await expect(parsePdfBuffer(Buffer.from("not-a-pdf"))).rejects.toThrow(
      /Unable to parse PDF/i
    );
  });
});

describe("LangChain chunking and vector similarity", () => {
  it("chunks pages while preserving page numbers and sequence indices", async () => {
    const longText = Array.from(
      { length: 20 },
      (_, idx) => `Sentence ${idx + 1} discusses vector retrieval accuracy and citations.`
    ).join(" ");

    const chunks = await chunkDocumentPages(
      [
        { pageNumber: 1, text: longText },
        { pageNumber: 2, text: "Page two summary about Gemini streaming." },
      ],
      { chunkSize: 300, chunkOverlap: 50 }
    );

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].pageNumber).toBe(1);
    expect(chunks[chunks.length - 1].pageNumber).toBe(2);
    expect(chunks.map((c) => c.chunkIndex)).toEqual(
      chunks.map((_, index) => index)
    );
  });

  it("computes cosine similarity and ranks chunks accurately", () => {
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 5);
    expect(cosineSimilarity([1, 0, 0], [0, 1, 0])).toBeCloseTo(0, 5);
    expect(cosineSimilarity([1, 0], [1, 0, 0])).toBe(0);

    const ranked = rankChunksBySimilarity({
      queryEmbedding: [1, 0, 0],
      topK: 2,
      minSimilarity: 0.4,
      chunks: [
        {
          documentId: "doc1",
          documentTitle: "Doc One",
          pageNumber: 3,
          chunkIndex: 0,
          content: "Highly relevant chunk",
          embedding: [0.95, 0.1, 0],
        },
        {
          documentId: "doc2",
          documentTitle: "Doc Two",
          pageNumber: 1,
          chunkIndex: 1,
          content: "Irrelevant orthogonal chunk",
          embedding: [0.05, 0.99, 0],
        },
        {
          documentId: "doc1",
          documentTitle: "Doc One",
          pageNumber: 5,
          chunkIndex: 2,
          content: "Moderately relevant chunk",
          embedding: [0.7, 0.7, 0],
        },
      ],
    });

    expect(ranked).toHaveLength(2);
    expect(ranked[0].pageNumber).toBe(3);
    expect(ranked[1].pageNumber).toBe(5);
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("builds grounded prompt and unique citations", async () => {
    const chunks = [
      {
        documentId: "doc1",
        documentTitle: "Architecture Spec",
        pageNumber: 4,
        chunkIndex: 2,
        content: "System uses HTTP-only cookies and JWT tokens.",
        score: 0.91,
      },
    ];

    const citations = buildCitationsFromChunks(chunks);
    expect(citations).toHaveLength(1);
    expect(citations[0].documentTitle).toBe("Architecture Spec");
    expect(citations[0].pageNumber).toBe(4);

    const prompt = await buildGroundedPrompt({
      question: "How is auth handled?",
      chunks,
      history: [{ role: "user", content: "Hi" }],
      responseStyle: "concise",
    });

    expect(prompt).toContain("STRICT GROUNDING RULES");
    expect(prompt).toContain("Architecture Spec");
    expect(prompt).toContain("How is auth handled?");
  });
});
