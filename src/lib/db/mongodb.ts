import mongoose from "mongoose";
import { getEnv } from "@/lib/env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__mongooseCache ?? {
  conn: null,
  promise: null,
};

global.__mongooseCache = cached;

/**
 * Connects to MongoDB using a global connection cache so Vercel serverless
 * functions reuse existing connections across warm invocations.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const { mongodbUri, mongodbDbName } = getEnv();
  if (!mongodbUri) {
    throw new Error(
      "MONGODB_URI is not configured. Please add MONGODB_URI to your environment variables."
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongodbUri, {
        dbName: mongodbDbName || undefined,
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export function resetDatabaseCacheForTests() {
  cached.conn = null;
  cached.promise = null;
}
