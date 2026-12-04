import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { getEnv } from "@/lib/env";

export async function GET() {
  const env = getEnv();
  let dbConnected = false;

  try {
    await connectToDatabase();
    dbConnected = mongoose.connection.readyState === 1;
  } catch {
    dbConnected = false;
  }

  return NextResponse.json({
    status: dbConnected ? "ok" : "degraded",
    service: "DocuChat",
    database: dbConnected ? "connected" : "disconnected",
    aiConfigured: Boolean(env.geminiApiKey),
    storageProvider: env.storageProvider,
    vectorSearchMode: env.useAtlasVectorSearch ? "atlas-vector-search" : "cosine-similarity",
    timestamp: new Date().toISOString(),
  });
}
