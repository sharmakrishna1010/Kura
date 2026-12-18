import { setServers } from "node:dns";
import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Store the cache globally so Next.js hot reload
// doesn't repeatedly create MongoDB connections.
declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached =
  globalThis.mongooseCache ??
  (globalThis.mongooseCache = {
    conn: null,
    promise: null,
  });

export async function connectDB(): Promise<typeof mongoose> {
  // Reuse an existing connection
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from environment variables");
  }

  // Create a connection only if one doesn't exist
  if (!cached.promise) {
    if (process.env.NODE_ENV === "development") {
      setServers(["1.1.1.1", "1.0.0.1"]);
    }

    cached.promise = mongoose
      .connect(uri, {
        dbName: process.env.MONGODB_DB ?? "kura",
        bufferCommands: false,
        autoIndex: process.env.NODE_ENV !== "production",
      })
      .then(() => mongoose);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
