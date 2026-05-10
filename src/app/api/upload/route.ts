import { NextRequest, NextResponse } from "next/server";
import { DocumentParserService } from "@/services/DocumentParserService";
import { TextChunkerService } from "@/services/TextChunkerService";
import { VectorStoreService } from "@/services/VectorStoreService";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const sessionId = formData.get("sessionId") as string | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!sessionId) {
      return NextResponse.json({ error: "No sessionId provided." }, { status: 400 });
    }
    if (!DocumentParserService.isSupportedType(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}. Accepted: PDF, TXT, CSV.` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const text = await DocumentParserService.parseFile(buffer, file.type);
    const chunks = await TextChunkerService.chunkText(text, file.name);
    await VectorStoreService.storeDocuments(chunks, sessionId);

    return NextResponse.json({
      message: "Document successfully processed and indexed.",
      chunksCount: chunks.length,
      fileName: file.name,
    });
  } catch (error: any) {
    console.error("Upload API Error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
