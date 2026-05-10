import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export interface TextChunk {
  text: string;
  source: string;
}

export class TextChunkerService {
  /**
   * Splits a large text into smaller optimized chunks.
   */
  static async chunkText(text: string, documentName: string): Promise<TextChunk[]> {
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const docs = await textSplitter.createDocuments([text], [{ source: documentName }]);
    
    return docs.map(doc => ({
      text: doc.pageContent,
      source: (doc.metadata.source as string) || documentName,
    }));
  }
}
