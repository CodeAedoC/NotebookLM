# NotebookLM RAG Clone

A full-stack **Retrieval-Augmented Generation (RAG)** web application that lets you upload documents and have a natural language conversation with their content — built with Next.js, MongoDB Atlas, and the Google Gemini API.

---

## Features

- Upload **PDF, TXT, and CSV** files
- Automatic chunking, embedding, and indexing into MongoDB Atlas Vector Search
- Session-isolated retrieval — answers only from files you uploaded in the current session
- Multi-file support with real-time indexing status
- Source citations shown beneath every AI response
- Tactical dark-mode UI

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React |
| LLM | Google Gemini (`gemini-3-flash-preview`) |
| Embeddings | `gemini-embedding-001` (3072 dimensions) |
| Vector Store | MongoDB Atlas Vector Search |
| PDF Parsing | `pdf-parse` with `pdfjs-dist` |

---

## Getting Started

### 1. Clone and install

```bash
git clone <your-repo-url>
cd GenAIRAG
npm install
```

### 2. Set up environment variables

Create a `.env` file in the root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=your_mongodb_atlas_connection_string
```

### 3. Configure MongoDB Atlas Vector Index

In your Atlas cluster, create a Search Index on the `notebooklm.documents` collection with this JSON:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 3072, "similarity": "cosine" },
    { "type": "filter", "path": "sessionId" }
  ]
}
```

Name the index `vector_index`.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## RAG Pipeline

```
Upload → Parse → Chunk → Embed (Gemini) → Store (MongoDB)
Query  → Embed → Vector Search (filtered by session) → Generate (Gemini)
```

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts       # Chat endpoint
│   │   └── upload/route.ts     # File upload & indexing endpoint
│   ├── page.tsx                # Main UI
│   └── globals.css
└── services/
    ├── DocumentParserService.ts  # PDF / TXT / CSV parsing
    ├── TextChunkerService.ts     # Text chunking
    ├── EmbeddingService.ts       # Gemini embeddings
    ├── VectorStoreService.ts     # MongoDB Atlas vector search
    └── LLMGenerationService.ts   # Gemini response generation
```
