import { GoogleGenAI } from "@google/genai";
import type { TextChunk } from "@/utils/text-chunking";

const MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const BATCH_SIZE = 16;

let client: GoogleGenAI | undefined;

function getClient(): GoogleGenAI {
    if (!client) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("GEMINI_API_KEY is missing from environment variables");
        }

        client = new GoogleGenAI({ apiKey });
    }

    return client;
}

export function assertGoogleConfigured(): void {
    getClient();
}

export async function embedTextChunks(
    chunks: TextChunk[]
): Promise<{ embeddings: number[][]; tokensUsed: number }> {
    const google = getClient();
    const embeddings: number[][] = [];
    let tokensUsed = 0;
    let usedEstimatedTokenCount = false;

    for (let offset = 0; offset < chunks.length; offset += BATCH_SIZE) {
        const batch = chunks.slice(offset, offset + BATCH_SIZE);
        const response = await google.models.embedContent({
            model: MODEL,
            contents: batch.map((chunk) => chunk.content),
            config: {
                taskType: "RETRIEVAL_DOCUMENT",
                outputDimensionality: EMBEDDING_DIMENSIONS,
            },
        });

        if (!response.embeddings || response.embeddings.length !== batch.length) {
            throw new Error("Google returned an unexpected number of embeddings");
        }

        for (const result of response.embeddings) {
            const values = result.values;
            if (
                !values ||
                values.length !== EMBEDDING_DIMENSIONS ||
                !values.every(Number.isFinite)
            ) {
                throw new Error("Google returned an invalid embedding vector");
            }

            const magnitude = Math.sqrt(
                values.reduce((sum, value) => sum + value * value, 0)
            );
            if (!Number.isFinite(magnitude) || magnitude === 0) {
                throw new Error("Google returned an embedding that cannot be normalized");
            }

            embeddings.push(values.map((value) => value / magnitude));
        }

        const promptTokenCount = response.usageMetadata?.promptTokenCount;
        if (
            typeof promptTokenCount === "number" &&
            Number.isSafeInteger(promptTokenCount) &&
            promptTokenCount > 0
        ) {
            tokensUsed += promptTokenCount;
            continue;
        }

        const embeddingTokenCounts = response.embeddings.map(
            (embedding) => embedding.statistics?.tokenCount
        );
        if (
            embeddingTokenCounts.every(
                (count): count is number =>
                    typeof count === "number" &&
                    Number.isSafeInteger(count) &&
                    count > 0
            )
        ) {
            tokensUsed += embeddingTokenCounts.reduce(
                (total, count) => total + count,
                0
            );
            continue;
        }

        usedEstimatedTokenCount = true;
        tokensUsed += batch.reduce((total, chunk) => total + chunk.tokenCount, 0);
    }

    if (usedEstimatedTokenCount) {
        console.warn(
            "Google did not report embedding token usage; using local chunk token estimates for monthly usage."
        );
    }

    return { embeddings, tokensUsed };
}
