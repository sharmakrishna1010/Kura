import { Types } from "mongoose";
import {
    Chunk,
    Conversation,
    Doc,
    Message,
} from "@/lib/models";
import { connectDB } from "@/lib/mongo";
import { addTokens } from "@/utils/token-usage";
import { assertGoogleConfigured } from "@/utils/google-ai";
import { embedQuery } from "@/utils/google-embeddings";
import { MAX_MESSAGE_CHARACTERS } from "@/utils/message-limits";
import {
    generateDocumentAnswer,
    type ChatHistoryMessage,
    type DocumentExcerpt,
} from "@/utils/gemini-chat";

const EMBEDDING_DIMENSIONS = 768;
const MAX_CONTEXT_CHUNKS = 10;
const MAX_CHUNKS_PER_PAGE = 2;
const CHAT_HISTORY_LIMIT = 8;
const MAX_MESSAGES_PER_ROLE = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function logProviderError(label: string, error: unknown): void {
    const statusCode =
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        typeof error.statusCode === "number"
            ? error.statusCode
            : undefined;

    console.error(label, {
        errorName: error instanceof Error ? error.name : "UnknownError",
        statusCode,
    });
}

export async function chatWithDocumentController(
    request: Request,
    userId: string,
    documentId: string
): Promise<Response> {
    if (!Types.ObjectId.isValid(documentId)) {
        return Response.json({ error: "Invalid document ID" }, { status: 400 });
    }

    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    if (!isRecord(payload) || typeof payload.message !== "string") {
        return Response.json(
            { error: "A message is required" },
            { status: 400 }
        );
    }

    if (
        payload.conversationId !== undefined &&
        (typeof payload.conversationId !== "string" ||
            !Types.ObjectId.isValid(payload.conversationId))
    ) {
        return Response.json(
            { error: "Invalid conversation ID" },
            { status: 400 }
        );
    }

    const question = payload.message.trim();
    if (question.length === 0) {
        return Response.json(
            { error: "A message is required" },
            { status: 400 }
        );
    }

    if (question.length > MAX_MESSAGE_CHARACTERS) {
        return Response.json(
            {
                error: `A message cannot exceed ${MAX_MESSAGE_CHARACTERS} characters`,
            },
            { status: 413 }
        );
    }

    try {
        assertGoogleConfigured();
    } catch (error) {
        console.error("Google chat service is not configured", {
            errorName: error instanceof Error ? error.name : "UnknownError",
        });
        return Response.json(
            {
                error: "Google Gemini is not configured. Set GEMINI_API_KEY and restart the app.",
            },
            { status: 503 }
        );
    }

    await connectDB();

    let conversation = null;
    if (typeof payload.conversationId === "string") {
        conversation = await Conversation.findOne({
            _id: payload.conversationId,
            userId,
        });
        if (!conversation) {
            return Response.json({ error: "Chat not found" }, { status: 404 });
        }

        if (!conversation.messageCountsInitialized) {
            const [userMessageCount, assistantMessageCount] = await Promise.all([
                Message.countDocuments({
                    conversationId: conversation._id,
                    userId,
                    role: "user",
                }),
                Message.countDocuments({
                    conversationId: conversation._id,
                    userId,
                    role: "assistant",
                }),
            ]);
            conversation = await Conversation.findOneAndUpdate(
                {
                    _id: conversation._id,
                    userId,
                    messageCountsInitialized: { $ne: true },
                },
                {
                    $set: {
                        userMessageCount,
                        assistantMessageCount,
                        messageCountsInitialized: true,
                    },
                },
                { new: true }
            ) ?? await Conversation.findOne({ _id: conversation._id, userId });
            if (!conversation) {
                return Response.json({ error: "Chat not found" }, { status: 404 });
            }
        }

        if (
            conversation.userMessageCount >= MAX_MESSAGES_PER_ROLE ||
            conversation.assistantMessageCount >= MAX_MESSAGES_PER_ROLE
        ) {
            return Response.json(
                {
                    error: `This chat has reached its limit of ${MAX_MESSAGES_PER_ROLE} messages from you and ${MAX_MESSAGES_PER_ROLE} replies. Start a new chat to continue.`,
                },
                { status: 409 }
            );
        }
    }

    const document = await Doc.findOne({
        _id: conversation?.documentId ?? documentId,
        userId,
        status: "ready",
    });
    if (!document) {
        return Response.json(
            { error: "Document not found or not ready" },
            { status: 404 }
        );
    }

    const chunks = await Chunk.find({
        documentId: document._id,
        userId,
    })
        .select("+embedding")
        .lean();

    if (chunks.length === 0) {
        return Response.json(
            { error: "This document has no searchable chunks" },
            { status: 422 }
        );
    }

    if (
        chunks.some(
            (chunk) =>
                chunk.embedding.length !== EMBEDDING_DIMENSIONS ||
                !chunk.embedding.every(Number.isFinite)
        )
    ) {
        return Response.json(
            {
                error: "This document uses an older embedding format. Upload it again to chat with it.",
            },
            { status: 409 }
        );
    }

    let queryEmbedding: Awaited<ReturnType<typeof embedQuery>>;
    try {
        queryEmbedding = await embedQuery(question);
    } catch (error) {
        logProviderError("Failed to embed document question", error);
        return Response.json(
            { error: "Could not search this document. Please try again." },
            { status: 502 }
        );
    }

    const rankedChunks = chunks
        .map((chunk) => ({
            page: chunk.page,
            content: chunk.content,
            score: chunk.embedding.reduce(
                (total: number, value: number, index: number) =>
                    total + value * queryEmbedding.embedding[index],
                0
            ),
        }))
        .sort((left, right) => right.score - left.score);

    const chunksByPage = new Map<number, typeof rankedChunks>();
    for (const chunk of rankedChunks) {
        const pageChunks = chunksByPage.get(chunk.page) ?? [];
        pageChunks.push(chunk);
        chunksByPage.set(chunk.page, pageChunks);
    }

    const relevantPages = [...chunksByPage.values()].sort(
        (left, right) => right[0].score - left[0].score
    );
    const selectedChunks: typeof rankedChunks = [];
    for (
        let rankOnPage = 0;
        rankOnPage < MAX_CHUNKS_PER_PAGE &&
        selectedChunks.length < MAX_CONTEXT_CHUNKS;
        rankOnPage += 1
    ) {
        for (const pageChunks of relevantPages) {
            const chunk = pageChunks[rankOnPage];
            if (chunk) {
                selectedChunks.push(chunk);
            }
            if (selectedChunks.length === MAX_CONTEXT_CHUNKS) {
                break;
            }
        }
    }

    const retrievedExcerpts: DocumentExcerpt[] = selectedChunks.map(
        ({ page, content }) => ({ page, content })
    );

    const previousMessages = conversation
        ? await Message.find({
              conversationId: conversation._id,
              userId,
          })
              .sort({ createdAt: -1 })
              .limit(CHAT_HISTORY_LIMIT)
              .lean()
        : [];

    const history: ChatHistoryMessage[] = previousMessages
        .reverse()
        .map((message) => ({
            role: message.role === "assistant" ? "assistant" : "user",
            content: message.content,
        }));

    let answer: Awaited<ReturnType<typeof generateDocumentAnswer>>;
    try {
        answer = await generateDocumentAnswer(
            question,
            retrievedExcerpts,
            history
        );
    } catch (error) {
        logProviderError("Failed to generate document answer", error);
        return Response.json(
            { error: "Could not generate an answer. Please try again." },
            { status: 502 }
        );
    }

    const newTitle = question.replace(/\s+/g, " ").slice(0, 80);
    if (!conversation) {
        conversation = await Conversation.create({
            userId,
            documentId: document._id,
            documentName: document.filename,
            title: newTitle,
            lastMessageAt: new Date(),
            messageCountsInitialized: true,
        });
    }

    const totalTokens =
        queryEmbedding.tokensUsed + answer.inputTokens + answer.outputTokens;
    await addTokens(userId, totalTokens);

    const conversationId = conversation._id;
    const title =
        conversation.title && conversation.title !== "New chat"
            ? conversation.title
            : newTitle;
    const userMessageId = new Types.ObjectId();
    const assistantMessageId = new Types.ObjectId();
    const session = await Conversation.startSession();
    let messageLimitReached = false;
    try {
        await session.withTransaction(async () => {
            const updatedConversation = await Conversation.findOneAndUpdate(
                {
                    _id: conversationId,
                    userId,
                    messageCountsInitialized: true,
                    userMessageCount: { $lt: MAX_MESSAGES_PER_ROLE },
                    assistantMessageCount: { $lt: MAX_MESSAGES_PER_ROLE },
                },
                {
                    $inc: {
                        userMessageCount: 1,
                        assistantMessageCount: 1,
                    },
                    $set: { title, lastMessageAt: new Date() },
                },
                { new: true, session }
            );
            if (!updatedConversation) {
                messageLimitReached = true;
                return;
            }

            await Message.create(
                [
                    {
                        _id: userMessageId,
                        conversationId,
                        userId,
                        role: "user",
                        content: question,
                        tokensIn: queryEmbedding.tokensUsed,
                    },
                    {
                        _id: assistantMessageId,
                        conversationId,
                        userId,
                        role: "assistant",
                        content: answer.answer,
                        citedPages: answer.citedPages,
                        tokensIn: answer.inputTokens,
                        tokensOut: answer.outputTokens,
                    },
                ],
                { session }
            );
        });
    } finally {
        await session.endSession();
    }

    if (messageLimitReached) {
        const chatExists = await Conversation.exists({ _id: conversationId, userId });
        if (!chatExists) {
            return Response.json({ error: "Chat not found" }, { status: 404 });
        }

        return Response.json(
            {
                error: `This chat has reached its limit of ${MAX_MESSAGES_PER_ROLE} messages from you and ${MAX_MESSAGES_PER_ROLE} replies. Start a new chat to continue.`,
            },
            { status: 409 }
        );
    }

    return Response.json({
        conversationId: conversationId.toString(),
        userMessage: {
            id: userMessageId.toString(),
            content: question,
        },
        assistantMessage: {
            id: assistantMessageId.toString(),
            content: answer.answer,
            citedPages: answer.citedPages,
        },
    });
}
