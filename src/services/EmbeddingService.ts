import { GoogleGenerativeAI } from "@google/generative-ai";

export class EmbeddingService {
  private static genAI: GoogleGenerativeAI;

  private static getGenAI() {
    if (!this.genAI) {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not defined.");
      }
      this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    }
    return this.genAI;
  }

  static async generateEmbedding(text: string): Promise<number[]> {
    const genAI = this.getGenAI();
    const model = genAI.getGenerativeModel({ model: "gemini-embedding-001" });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  static async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    const genAI = this.getGenAI();
    const model = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

    const BATCH_SIZE = 100;
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
      const batchTexts = texts.slice(i, i + BATCH_SIZE);
      const result = await model.batchEmbedContents({
        requests: batchTexts.map((text) => ({
          content: { role: "user", parts: [{ text }] },
        })),
      });
      allEmbeddings.push(...result.embeddings.map((e) => e.values));
    }

    return allEmbeddings;
  }
}
