import { NextRequest, NextResponse } from "next/server";
import { VectorStoreService } from "@/services/VectorStoreService";
import { LLMGenerationService } from "@/services/LLMGenerationService";

export async function POST(req: NextRequest) {
  try {
    const { query, sessionId } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Query is required." }, { status: 400 });
    }
    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
    }

    // 1. Retrieval — scoped to this session only
    const relevantChunks = await VectorStoreService.retrieveRelevantChunks(query, sessionId, 8);
    console.log(`[RAG] Session ${sessionId}: Retrieved ${relevantChunks.length} chunks for query: "${query}"`);

    if (relevantChunks.length === 0) {
      return NextResponse.json({
        answer: "No document has been uploaded yet in this session. Please upload a PDF first!",
        chunksUsed: 0,
        sources: [],
      });
    }

    // 2. Generation
    const answer = await LLMGenerationService.generateGroundedResponse(query, relevantChunks as any);

    // 3. Return unique sources used
    const sources = [...new Set(relevantChunks.map((c) => c.source))];

    return NextResponse.json({ answer, chunksUsed: relevantChunks.length, sources });
  } catch (error: any) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
