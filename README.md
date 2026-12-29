<div align="center">
  <img src="docs/images/banner.svg" alt="DocuChat Banner" width="100%" />

  <h1>DocuChat — AI-Powered PDF &amp; Document RAG Platform</h1>
  <p>
    Upload PDFs, index semantic vector embeddings, and chat with your documents using
    <strong>Google Gemini</strong>, <strong>LangChain</strong>, and <strong>MongoDB Atlas</strong> — with verifiable page-level citations and zero hallucination guardrails.
  </p>

  <p>
    <a href="https://docuchat-beige-one.vercel.app" target="_blank" rel="noopener noreferrer">
      <img src="https://img.shields.io/badge/Live_Demo-Visit_DocuChat-4F46E5?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo on Vercel" />
    </a>
    <img src="https://img.shields.io/badge/Next.js-16_App_Router-black?style=for-the-badge&logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas_Vector-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Google_Gemini-RAG_AI-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Gemini" />
    <img src="https://img.shields.io/badge/LangChain-TextSplitters-1C3C3C?style=for-the-badge" alt="LangChain" />
  </p>
</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Live Demo](#live-demo)
- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [Application Screenshots](#application-screenshots)
- [System Architecture](#system-architecture)
- [RAG Pipeline Workflow](#rag-workflow)
- [Folder Structure](#folder-structure)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Configuration](#environment-configuration)
- [Database Schema Overview](#database-schema-overview)
- [API Documentation](#api-documentation)
- [AI & RAG Implementation Details](#ai--rag-implementation-details)
- [Deployment](#deployment)
- [Vercel Readiness](#vercel-readiness)
- [Future Enhancements](#future-enhancements)
- [Developer & Support](#developer--support)

---

## Project Overview

**DocuChat** is a full-stack, multi-tenant AI SaaS platform built with Next.js App Router that enables users to upload PDF documents and conduct natural-language Q&A grounded strictly in their own files. Unlike generic chatbots, DocuChat extracts per-page text, splits content into overlapping semantic chunks via LangChain, generates high-dimensional vector embeddings via Google Gemini, retrieves relevant passages using cosine similarity / MongoDB Atlas `$vectorSearch`, and streams cited responses referencing exact document titles and page numbers.

---

## Live Demo

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_DocuChat-4F46E5?style=for-the-badge&logo=vercel&logoColor=white)](https://docuchat-beige-one.vercel.app)

- **Production URL**: [https://docuchat-beige-one.vercel.app](https://docuchat-beige-one.vercel.app)

> **Note on Live Production Functionality**: The frontend and public routes are live on Vercel. Full authentication persistence, PDF upload/storage, and live Gemini RAG Q&A require configuring the `MONGODB_URI` (MongoDB Atlas) and `GEMINI_API_KEY` (Google Gemini API) environment variables in the Vercel project settings.

---

## Problem Statement

Researchers, engineers, analysts, and students regularly work with lengthy technical specs, contracts, financial reports, and academic papers. Keyword search (`Ctrl+F`) misses semantic intent across phrasing variations, while general-purpose LLMs frequently hallucinate facts or lack access to private multi-document corpora with verifiable provenance.

---

## Objectives

1. **Genuine Vector RAG**: Implement an end-to-end Retrieval-Augmented Generation pipeline—never substituting keyword search for vector similarity retrieval.
2. **Strict Grounding & Citations**: Display source document names, exact page numbers, relevance scores, and text excerpts, and decline to answer when uploaded documents lack supporting context.
3. **Production Security & Multi-Tenancy**: Enforce JWT authentication (`httpOnly` cookies) and `userId` ownership isolation across all documents, chunks, files, conversations, and bookmarks.
4. **Serverless Portability**: Eliminate local filesystem dependency for uploaded PDFs using an external storage abstraction (`@vercel/blob` or MongoDB GridFS) and cached Mongoose connections.

---

## Key Features

- **Secure Authentication**: User registration, login, logout, bcrypt password hashing, HS256 JWT sessions via `jose`, and route protection via Next.js `proxy.ts`.
- **Multi-PDF Management**: Batch upload up to 5 PDFs (configurable max size), MIME + `%PDF-` signature validation, category & tag organization, search & filtering, inline PDF preview modal, and cascading deletion.
- **Real RAG Pipeline**:
  - Per-page text extraction and cleaning via `unpdf`
  - Semantic overlapping chunking via LangChain `RecursiveCharacterTextSplitter`
  - Document and query embeddings via `@google/genai`
  - Dual-mode vector retrieval: MongoDB Atlas `$vectorSearch` or exact cosine similarity
  - Grounded streaming answers via Google Gemini with `[Document Title, p. X]` citations
- **Interactive AI Workspace**: Single-document and cross-document chat, NDJSON real-time token streaming, suggested prompts, expandable citation excerpts, copy answer button, bookmarking, and full conversation history.
- **Dashboard & Personalization**: Live KPI metrics, processing status overview, recent documents/threads, profile & password management, dark/light/system theme toggle, and tunable RAG settings (`topK`, similarity floor, response style).

---

## Application Screenshots

> All screenshots below were captured directly from the running DocuChat production build.

| Landing Page | Workspace Dashboard |
| :---: | :---: |
| ![DocuChat Landing Page](docs/images/landing.png) | ![DocuChat Dashboard](docs/images/dashboard.png) |

| Document Library | Multi-PDF Upload & Indexing |
| :---: | :---: |
| ![Document Library](docs/images/documents.png) | ![PDF Upload Page](docs/images/upload.png) |

| AI Chat with Vector Citations | Bookmarked Answers |
| :---: | :---: |
| ![AI Chat Interface](docs/images/chat.png) | ![Bookmarked Answers](docs/images/bookmarks.png) |

| Mobile Responsive View (375px) |
| :---: |
| <img src="docs/images/mobile-dashboard.png" alt="Mobile Dashboard" width="320" /> |

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser (Next.js App Router + Tailwind + shadcn/ui)"] --> P["Next.js Proxy Guard (JWT Verification)"]
    P --> API["Next.js Serverless API Routes"]
    API --> AUTH["Auth & Ownership Layer (jose + bcryptjs)"]
    API --> ST["Storage Abstraction (Vercel Blob / MongoDB GridFS)"]
    API --> RAG["RAG Engine (unpdf + LangChain + Gemini)"]
    RAG --> DB[("MongoDB Atlas: Users, Documents, DocumentChunks, Conversations, Messages, Bookmarks")]
    RAG --> GEM["Google Gemini API (Embeddings + Streaming LLM)"]
```

---

## RAG Workflow

```mermaid
flowchart TD
    A["1. Upload PDF(s)"] --> B["2. Validate MIME, Size & %PDF- Header"]
    B --> C["3. Store Binary in Vercel Blob or GridFS"]
    C --> D["4. Extract & Clean Per-Page Text (unpdf)"]
    D --> E["5. Chunk Text with Page Provenance (LangChain)"]
    E --> F["6. Generate Embeddings (Gemini Embedding Model)"]
    F --> G["7. Persist Chunks & Vectors in DocumentChunks"]
    H["8. User Asks Question"] --> I["9. Embed Query Vector"]
    I --> J["10. Vector Similarity Search ($vectorSearch / Cosine)"]
    J --> K{"Chunks >= Similarity Threshold?"}
    K -- "No" --> L["Return Honest No-Context Response (Anti-Hallucination)"]
    K -- "Yes" --> M["Build Grounded LangChain Prompt + Stream Gemini Answer"]
    M --> N["Display Answer + Document & Page Citations"]
```

---

## Folder Structure

```text
DocuChat/
├── docs/
│   ├── atlas-vector-index.json     # MongoDB Atlas Vector Search index definition
│   └── images/                     # Genuine application screenshots & SVG banner
├── src/
│   ├── app/
│   │   ├── (app)/                  # Protected workspace pages (AppShell layout)
│   │   │   ├── bookmarks/          # Saved AI answers & citations
│   │   │   ├── chat/               # New chat & /chat/[id] threads
│   │   │   ├── dashboard/          # Workspace metrics & recent activity
│   │   │   ├── documents/          # Searchable PDF library + inline preview
│   │   │   ├── history/            # Conversation history management
│   │   │   ├── profile/            # Profile details & password security
│   │   │   ├── settings/           # Theme & RAG pipeline tuning
│   │   │   ├── support/            # In-app Contact & Support center
│   │   │   └── upload/             # Multi-PDF drag & drop uploader
│   │   ├── api/                    # Serverless API route handlers
│   │   │   ├── auth/               # signup, login, logout, me
│   │   │   ├── bookmarks/          # list, create, delete
│   │   │   ├── chat/               # streaming RAG endpoint (NDJSON)
│   │   │   ├── conversations/      # list, create, get, patch, delete
│   │   │   ├── dashboard/          # aggregated workspace stats
│   │   │   ├── documents/          # upload, list, get, patch, delete, file stream
│   │   │   ├── health/             # service & DB diagnostics
│   │   │   ├── profile/            # profile & password updates
│   │   │   └── settings/           # theme & RAG preferences
│   │   ├── login/                  # Login page
│   │   ├── signup/                 # Signup page
│   │   ├── icon.svg                # Application icon
│   │   ├── not-found.tsx           # Custom 404 page
│   │   └── page.tsx                # Public landing page
│   ├── components/                 # UI primitives, AppShell, ChatWorkspace, Branding
│   ├── config/
│   │   └── site.ts                 # Centralized app & developer branding config
│   ├── lib/
│   │   ├── api/                    # API auth guard & ObjectId validation
│   │   ├── auth/                   # bcrypt password & jose JWT session helpers
│   │   ├── db/                     # Cached serverless MongoDB connection
│   │   ├── rag/                    # pdf-parser, chunker, embeddings, vector-search, generator, pipeline
│   │   ├── storage/                # Vercel Blob + MongoDB GridFS storage provider
│   │   ├── validation/             # Zod input schemas
│   │   ├── env.ts                  # Typed environment configuration
│   │   └── utils.ts                # Formatting & Tailwind utilities
│   ├── models/                     # Mongoose schemas (User, Document, DocumentChunk, Conversation, Message, Bookmark)
│   └── proxy.ts                    # Next.js 16 route protection middleware
├── tests/
│   ├── integration/                # MongoDB + GridFS + PDF + Vector Search tests
│   └── unit/                       # RAG, Auth, Validation, and Branding unit tests
├── .env.example                    # Environment variables template
├── next.config.ts                  # Next.js configuration
└── package.json                    # Scripts and dependencies
```

---

## Installation & Local Setup

### Prerequisites

- **Node.js** `>= 20.x`
- **MongoDB Atlas** cluster (or local MongoDB URI)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/prashantkumardeveloper/DocuChat.git
cd DocuChat

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your MONGODB_URI, AUTH_SECRET, and GEMINI_API_KEY

# 4. Run development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Quality Checks & Production Build

```bash
npm run typecheck   # TypeScript verification
npm run lint        # ESLint checks
npm test            # Unit & integration tests (Vitest + MongoMemoryServer)
npm run build       # Production build
npm run start       # Start production server
```

---

## Environment Configuration

See [`.env.example`](.env.example) for the full template:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | No | Database name (default: `docuchat`) |
| `USE_ATLAS_VECTOR_SEARCH` | No | Set `"true"` to use Atlas `$vectorSearch` (default: `"false"`, uses exact cosine similarity) |
| `MONGODB_VECTOR_INDEX` | No | Atlas Vector Search index name (default: `docuchat_vector_index`) |
| `AUTH_SECRET` | Yes | Secret key (`>= 16` chars) for HS256 JWT signing |
| `AUTH_COOKIE_NAME` | No | Session cookie name (default: `docuchat_session`) |
| `GEMINI_API_KEY` | Yes | Google Gemini API key for embeddings and chat generation |
| `GEMINI_CHAT_MODEL` | No | Gemini chat model (default: `gemini-2.5-flash`) |
| `GEMINI_EMBEDDING_MODEL` | No | Gemini embedding model (default: `gemini-embedding-001`) |
| `STORAGE_PROVIDER` | No | `"vercel-blob"` or `"gridfs"` (auto-selects `vercel-blob` when `BLOB_READ_WRITE_TOKEN` is set) |
| `BLOB_READ_WRITE_TOKEN` | No | Vercel Blob token for external object storage |
| `MAX_PDF_SIZE_MB` | No | Maximum file size per PDF (default: `10`) |
| `MAX_FILES_PER_UPLOAD` | No | Maximum PDFs per batch upload (default: `5`) |

---

## Database Schema Overview

| Collection / Model | Key Fields | Purpose |
| :--- | :--- | :--- |
| **Users** | `name`, `email`, `passwordHash`, `title`, `bio`, `preferences` | User accounts, security credentials, and RAG/theme settings |
| **Documents** | `userId`, `title`, `fileName`, `fileSize`, `storageProvider`, `storageKey`, `category`, `tags`, `pageCount`, `chunkCount`, `status`, `errorMessage` | Uploaded PDF metadata and processing lifecycle |
| **DocumentChunks** | `documentId`, `userId`, `documentTitle`, `pageNumber`, `chunkIndex`, `content`, `embedding`, `embeddingModel` | Text chunks and vector embeddings with page provenance |
| **Conversations** | `userId`, `title`, `documentIds`, `messageCount`, `lastMessageAt` | Multi-document chat sessions |
| **Messages** | `conversationId`, `userId`, `role`, `content`, `citations`, `isGrounded` | Chat turns with attached vector citations |
| **Bookmarks** | `userId`, `messageId`, `conversationId`, `question`, `answer`, `citations` | User-pinned AI responses and references |

---

## API Documentation

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Database, storage, and AI configuration health status |
| `POST` | `/api/auth/signup` | Public | Register a new account and issue `httpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue session cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user profile & preferences |
| `PATCH` / `PUT` | `/api/profile` | Protected | Update profile details (`PATCH`) or change password (`PUT`) |
| `PATCH` | `/api/settings` | Protected | Save theme and RAG tuning preferences |
| `GET` | `/api/dashboard` | Protected | Return workspace KPIs, recent docs, and recent conversations |
| `GET` / `POST` | `/api/documents` | Protected | Search/filter user PDFs (`GET`) or upload & index PDFs (`POST`) |
| `GET` / `PATCH` / `DELETE` | `/api/documents/[id]` | Protected | Fetch, organize metadata, or delete PDF + chunks + storage file |
| `GET` | `/api/documents/[id]/file` | Protected | Stream PDF binary for authenticated preview |
| `GET` / `POST` | `/api/conversations` | Protected | List or create RAG conversations |
| `GET` / `PATCH` / `DELETE` | `/api/conversations/[id]` | Protected | Load messages, rename/update linked docs, or delete thread |
| `POST` | `/api/chat` | Protected | Stream grounded RAG answer (NDJSON) with vector citations |
| `GET` / `POST` | `/api/bookmarks` | Protected | List or bookmark an assistant message |
| `DELETE` | `/api/bookmarks/[id]` | Protected | Remove a saved bookmark |

---

## AI & RAG Implementation Details

1. **Page-Aware Extraction**: `parsePdfBuffer` uses `unpdf` in serverless mode to extract text per page (`mergePages: false`) and runs `cleanExtractedText` to repair hyphenated line breaks and control characters.
2. **LangChain Splitting**: `chunkDocumentPages` feeds each page through LangChain's `RecursiveCharacterTextSplitter` (default `1000` chars, `200` overlap) while preserving `pageNumber` and `chunkIndex`.
3. **Vector Embeddings**: `GeminiEmbeddingProvider` uses `@google/genai` to embed chunks with `RETRIEVAL_DOCUMENT` task type and user questions with `RETRIEVAL_QUERY` task type.
4. **Vector Similarity Retrieval**:
   - When `USE_ATLAS_VECTOR_SEARCH=true`, `retrieveRelevantChunks` runs MongoDB Atlas `$vectorSearch` pre-filtered by `userId` and `documentId` (index template provided in [`docs/atlas-vector-index.json`](docs/atlas-vector-index.json)).
   - When Atlas Vector Search is not enabled (e.g., local MongoDB or M0 development), DocuChat executes exact mathematical **cosine similarity** over the user's stored chunk vectors and filters out results below `ragMinSimilarity`.
5. **Grounded Streaming Generation**: `buildGroundedPrompt` uses LangChain `PromptTemplate` to enforce citation formatting (`[Document Title, p. X]`) and strict anti-hallucination rules before streaming tokens from Gemini via `/api/chat`.

---

## Deployment

DocuChat is deployed on **Vercel** (project: `docuchat`) and connected directly to the **`main`** branch of this GitHub repository (`prashantkumardeveloper/DocuChat`) for automatic production builds and deployments on future pushes.

- **Live Production URL**: [https://docuchat-beige-one.vercel.app](https://docuchat-beige-one.vercel.app)
- **Production Storage**: Configured for Vercel Blob (`STORAGE_PROVIDER=vercel-blob`)
- **Vector Search Mode**: Cosine similarity fallback (`USE_ATLAS_VECTOR_SEARCH=false`) until an Atlas Vector Search index is configured
- **Environment Prerequisites**: Full database persistence, PDF indexing, and AI-powered RAG responses require `MONGODB_URI` (MongoDB Atlas) and `GEMINI_API_KEY` (Google Gemini API) to be configured in Vercel's Production environment variables.

---

## Vercel Readiness

DocuChat is architected for zero-modification Vercel deployment:
- No permanent local filesystem uploads (`vercel-blob` + MongoDB `gridfs` fallback).
- Global Mongoose connection caching in `src/lib/db/mongodb.ts`.
- Environment-driven configuration with zero hardcoded localhost URLs.
- All external packages (`mongoose`, `unpdf`, `bcryptjs`) declared in `serverExternalPackages`.

---

## Future Enhancements

- OCR fallback (Tesseract / Document AI) for scanned image-only PDFs
- Support for `.docx`, `.md`, and `.csv` knowledge sources
- Team workspaces with shared document collections and role-based access
- Exportable Q&A research briefs (Markdown & PDF)

---

## Developer & Support

<p>
  <strong>Developed by Prashant Kumar</strong><br />
  Full-Stack &amp; AI/ML Engineer
</p>

- **Email**: [developer.prashant@gmail.com](mailto:developer.prashant@gmail.com)
- **Mobile**: [+91 8102985206](tel:+918102985206)
- **GitHub Profile**: [https://github.com/prashantkumardeveloper](https://github.com/prashantkumardeveloper)
- **Repository**: [https://github.com/prashantkumardeveloper/DocuChat](https://github.com/prashantkumardeveloper/DocuChat)
