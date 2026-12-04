import { GoogleGenAI } from "@google/genai";
import { getEnv } from "@/lib/env";

function getGeminiClient(): GoogleGenAI {
  const { geminiApiKey } = getEnv();
  if (!geminiApiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add a valid Google Gemini API key to generate embeddings and AI answers."
    );
  }
  return new GoogleGenAI({ apiKey: geminiApiKey });
}

export interface EmbeddingProvider {
  embedTexts(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
  readonly modelName: string;
}

/**
 * Generates vector embeddings via the official Google GenAI SDK.
 * Batches document chunks to respect API limits and keep latency predictable.
 */
export class GeminiEmbeddingProvider implements EmbeddingProvider {
  public readonly modelName: string;
  private readonly client: GoogleGenAI;

  constructor(modelName?: string) {
    this.modelName = modelName ?? getEnv().geminiEmbeddingModel;
    this.client = getGeminiClient();
  }

  async embedQuery(text: string): Promise<number[]> {
    const response = await this.client.models.embedContent({
      model: this.modelName,
      contents: text,
      config: {
        taskType: "RETRIEVAL_QUERY",
      },
    });

    const values = response.embeddings?.[0]?.values;
    if (!values || values.length === 0) {
      throw new Error("Gemini returned an empty embedding vector for the query.");
    }
    return values;
  }

  async embedTexts(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const batchSize = 40;
    const allVectors: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const response = await this.client.models.embedContent({
        model: this.modelName,
        contents: batch,
        config: {
          taskType: "RETRIEVAL_DOCUMENT",
        },
      });

      const vectors = (response.embeddings ?? []).map((item) => item.values ?? []);
      if (vectors.length !== batch.length || vectors.some((v) => v.length === 0)) {
        throw new Error(
          `Gemini embedding batch mismatch: expected ${batch.length} vectors, received ${vectors.length}.`
        );
      }
      allVectors.push(...vectors);
    }

    return allVectors;
  }
}

export function createEmbeddingProvider(): EmbeddingProvider {
  return new GeminiEmbeddingProvider();
}
