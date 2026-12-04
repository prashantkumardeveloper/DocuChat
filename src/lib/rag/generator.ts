import { GoogleGenAI } from "@google/genai";
import { PromptTemplate } from "@langchain/core/prompts";
import { getEnv } from "@/lib/env";
import type { RetrievedChunk } from "@/lib/rag/vector-search";
import type { ICitation } from "@/models";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export const NO_CONTEXT_FALLBACK_MESSAGE =
  "I could not find relevant information in the selected documents to answer your question. Try selecting additional documents or rephrasing your query.";

const RAG_PROMPT_TEMPLATE = PromptTemplate.fromTemplate(`You are DocuChat AI, a precise document question-answering assistant.

STRICT GROUNDING RULES:
1. Answer ONLY using the provided DOCUMENT CONTEXT EXCERPTS below.
2. NEVER invent facts, figures, dates, or claims not directly supported by the excerpts.
3. Cite your sources inline after each relevant statement using the exact format [Document Title, p. X].
4. If the excerpts do NOT contain enough information to answer the question, respond clearly: "I could not find information about that in the selected documents." and explain briefly what is missing.
5. Response style preference: {responseStyleGuidance}

RECENT CONVERSATION HISTORY:
{historyText}

DOCUMENT CONTEXT EXCERPTS:
{contextText}

USER QUESTION:
{question}

GROUNDED ANSWER:`);

function getStyleGuidance(style: "concise" | "balanced" | "detailed"): string {
  switch (style) {
    case "concise":
      return "Keep the answer concise, direct, and under 4 sentences or brief bullet points.";
    case "detailed":
      return "Provide a thorough, well-structured answer with clear headings or bullet points and full supporting details from the excerpts.";
    case "balanced":
    default:
      return "Provide a clear, well-structured answer with key details and citations.";
  }
}

export function buildContextText(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (chunk, idx) =>
        `[Excerpt ${idx + 1} | Source: "${chunk.documentTitle}" | Page: ${chunk.pageNumber} | Relevance: ${(chunk.score * 100).toFixed(1)}%]\n${chunk.content}`
    )
    .join("\n\n---\n\n");
}

export function buildCitationsFromChunks(chunks: RetrievedChunk[]): ICitation[] {
  const seen = new Set<string>();
  const citations: ICitation[] = [];

  for (const chunk of chunks) {
    const key = `${chunk.documentId}:${chunk.pageNumber}:${chunk.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);

    citations.push({
      documentId: chunk.documentId,
      documentTitle: chunk.documentTitle,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      score: Number(chunk.score.toFixed(4)),
      excerpt:
        chunk.content.length > 220
          ? `${chunk.content.slice(0, 217).trim()}...`
          : chunk.content,
    });
  }

  return citations;
}

export async function buildGroundedPrompt(params: {
  question: string;
  chunks: RetrievedChunk[];
  history: ConversationTurn[];
  responseStyle?: "concise" | "balanced" | "detailed";
}): Promise<string> {
  const historyText =
    params.history.length > 0
      ? params.history
          .slice(-6)
          .map((turn) => `${turn.role === "user" ? "User" : "Assistant"}: ${turn.content}`)
          .join("\n")
      : "None";

  return RAG_PROMPT_TEMPLATE.format({
    responseStyleGuidance: getStyleGuidance(params.responseStyle ?? "balanced"),
    historyText,
    contextText: buildContextText(params.chunks),
    question: params.question,
  });
}

/**
 * Streams a grounded RAG response from Google Gemini based strictly on the
 * retrieved vector chunks.
 */
export async function streamGroundedAnswer(params: {
  question: string;
  chunks: RetrievedChunk[];
  history: ConversationTurn[];
  responseStyle?: "concise" | "balanced" | "detailed";
}): Promise<AsyncIterable<string>> {
  const { geminiApiKey, geminiChatModel } = getEnv();
  if (!geminiApiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in your environment variables."
    );
  }

  const prompt = await buildGroundedPrompt(params);
  const ai = new GoogleGenAI({ apiKey: geminiApiKey });

  const stream = await ai.models.generateContentStream({
    model: geminiChatModel,
    contents: prompt,
    config: {
      temperature: 0.2,
    },
  });

  async function* textIterator(): AsyncIterable<string> {
    for await (const chunk of stream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  }

  return textIterator();
}
