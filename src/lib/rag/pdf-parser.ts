import { extractText } from "unpdf";

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ParsedPdfResult {
  totalPages: number;
  pages: ExtractedPage[];
  excerpt: string;
}

/**
 * Normalizes raw PDF-extracted text by removing control characters, repairing
 * hyphenated line breaks, and collapsing excessive whitespace while preserving
 * paragraph breaks.
 */
export function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/([a-zA-Z])-\n([a-zA-Z])/g, "$1$2")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Extracts and cleans text per page from a PDF buffer using unpdf's serverless
 * PDF.js runtime so every chunk keeps an accurate 1-based page number.
 */
export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedPdfResult> {
  if (!buffer || buffer.length === 0) {
    throw new Error("Uploaded PDF file is empty.");
  }

  let extraction: { totalPages: number; text: string[] };
  try {
    extraction = await extractText(new Uint8Array(buffer), { mergePages: false });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown PDF parsing error";
    throw new Error(
      `Unable to parse PDF file. Ensure it is not corrupted or password-protected (${message}).`
    );
  }

  const pages: ExtractedPage[] = extraction.text
    .map((pageText, index) => ({
      pageNumber: index + 1,
      text: cleanExtractedText(pageText ?? ""),
    }))
    .filter((page) => page.text.length > 0);

  if (pages.length === 0) {
    throw new Error(
      "No readable text was found in this PDF. Scanned image-only PDFs require OCR before indexing."
    );
  }

  const combinedPreview = pages.map((p) => p.text).join(" ");
  const excerpt =
    combinedPreview.length > 320
      ? `${combinedPreview.slice(0, 317).trim()}...`
      : combinedPreview;

  return {
    totalPages: extraction.totalPages || pages.length,
    pages,
    excerpt,
  };
}
