import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";

import { connectDB } from "../lib/mongo";
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import {
    Doc,
    Chunk,
    Conversation,
    Message,
    UsageMonthly,
    UsageDaily,
    RateLimit,
} from "../lib/models";

loadEnvConfig(process.cwd());

async function main() {
    await connectDB();

    console.log("Connected to MongoDB.");

    const models = [
        Doc,
        Chunk,
        Conversation,
        Message,
        UsageMonthly,
        UsageDaily,
        RateLimit,
    ];

    for (const model of models) {
        await model.createIndexes();

        console.log(
            `Indexes created for: ${model.collection.collectionName}`
        );
    }

    console.log("All indexes are ready.");
}

main()
    .catch((error) => {
        console.error("Index synchronization failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
