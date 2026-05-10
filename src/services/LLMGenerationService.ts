import { GoogleGenerativeAI } from "@google/generative-ai";
import { SearchResult } from "./VectorStoreService";

export class LLMGenerationService {
  static async generateGroundedResponse(query: string, results: SearchResult[]): Promise<string> {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not defined.");
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel(
      { model: "gemini-3-flash-preview" },
      { apiVersion: "v1beta" }
    );

    const formattedContext = results
      .map((res) => `[Source: ${res.source}]\n${res.text}`)
      .join("\n\n");

    const prompt = `You are a friendly and helpful AI Assistant for a Google NotebookLM clone.

Your behavior rules:
1. For greetings, casual conversation, or general questions (e.g. "Hi", "Hello", "How are you?"), respond warmly and briefly introduce yourself as a document assistant.
2. For document questions, use the context below to answer as best you can. If you only have partial information, still provide what you know from the context.
3. For "summarize" requests, summarize the content from the provided context chunks — do not refuse just because you don't have every page.
4. ONLY say "I cannot find that information in the uploaded document" if the context is truly empty or completely unrelated to the question.
5. Cite the source filename where appropriate.

Context from uploaded document (${results.length} relevant chunks):
${formattedContext}

User Message: ${query}`;

    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error("Error generating response:", error);
      throw new Error("Failed to generate response from Gemini.");
    }
  }
}
