import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | undefined;

export function getGoogleAI(): GoogleGenAI {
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
    getGoogleAI();
}
