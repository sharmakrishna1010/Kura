import { UsageMonthly } from "@/lib/models";

export async function addTokens(userId: string, tokens: number): Promise<void> {
    if (!Number.isSafeInteger(tokens) || tokens <= 0) {
        throw new Error("Token usage must be a positive integer");
    }

    const period = new Date().toISOString().slice(0, 7);
    await UsageMonthly.updateOne(
        { userId, period },
        { $inc: { tokensUsed: tokens } },
        { upsert: true }
    );
}
