export function getEnv() {
  return {
    mongodbUri: process.env.MONGODB_URI ?? "",
    mongodbDbName: process.env.MONGODB_DB_NAME ?? "docuchat",
    useAtlasVectorSearch: process.env.USE_ATLAS_VECTOR_SEARCH === "true",
    mongodbVectorIndex: process.env.MONGODB_VECTOR_INDEX ?? "docuchat_vector_index",
    authSecret: process.env.AUTH_SECRET ?? "",
    authCookieName: process.env.AUTH_COOKIE_NAME ?? "docuchat_session",
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    geminiChatModel: process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash",
    geminiEmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL ?? "gemini-embedding-001",
    storageProvider:
      process.env.STORAGE_PROVIDER === "vercel-blob" || Boolean(process.env.BLOB_READ_WRITE_TOKEN)
        ? ("vercel-blob" as const)
        : ("gridfs" as const),
    blobReadWriteToken: process.env.BLOB_READ_WRITE_TOKEN ?? "",
    maxPdfSizeMb: Number(process.env.MAX_PDF_SIZE_MB ?? "10"),
    maxFilesPerUpload: Number(process.env.MAX_FILES_PER_UPLOAD ?? "5"),
    ragChunkSize: Number(process.env.RAG_CHUNK_SIZE ?? "1000"),
    ragChunkOverlap: Number(process.env.RAG_CHUNK_OVERLAP ?? "200"),
    ragTopK: Number(process.env.RAG_TOP_K ?? "6"),
    ragMinSimilarity: Number(process.env.RAG_MIN_SIMILARITY ?? "0.25"),
  };
}
