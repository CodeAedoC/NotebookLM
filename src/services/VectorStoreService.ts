import clientPromise from "@/lib/mongodb";
import { EmbeddingService } from "./EmbeddingService";

export interface SearchResult {
  text: string;
  source: string;
  score: number;
}

export class VectorStoreService {
  private static readonly dbName = "notebooklm";
  private static readonly collectionName = "documents";
  private static readonly indexName = "vector_index";

  private static async getCollection() {
    const client = await clientPromise;
    const db = client.db(this.dbName);
    return db.collection(this.collectionName);
  }

  static async storeDocuments(chunks: { text: string; source: string }[], sessionId: string): Promise<void> {
    const collection = await this.getCollection();
    const texts = chunks.map((c) => c.text);
    const embeddings = await EmbeddingService.generateEmbeddingsBatch(texts);
    const documents = chunks.map((chunk, i) => ({
      text: chunk.text,
      source: chunk.source,
      sessionId,
      embedding: embeddings[i],
      createdAt: new Date(),
    }));
    await collection.insertMany(documents);
  }

  static async retrieveRelevantChunks(query: string, sessionId: string, k: number = 8): Promise<SearchResult[]> {
    const collection = await this.getCollection();
    const queryEmbedding = await EmbeddingService.generateEmbedding(query);
    const pipeline = [
      {
        $vectorSearch: {
          index: this.indexName,
          path: "embedding",
          queryVector: queryEmbedding,
          numCandidates: 200,
          limit: k,
          filter: { sessionId },
        },
      },
      {
        $project: {
          _id: 0,
          text: 1,
          source: 1,
          sessionId: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ];
    const results = await collection.aggregate(pipeline).toArray();
    return results as SearchResult[];
  }

  static async getSessionSources(sessionId: string): Promise<string[]> {
    const collection = await this.getCollection();
    const sources = await collection.distinct("source", { sessionId });
    return sources as string[];
  }
}
