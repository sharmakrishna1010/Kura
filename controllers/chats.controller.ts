import { Types } from "mongoose";
import { Conversation, Doc, Message } from "@/lib/models";
import { connectDB } from "@/lib/mongo";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isValidObjectId(value: string): boolean {
    return Types.ObjectId.isValid(value);
}

export async function createChatController(
    request: Request,
    userId: string
): Promise<Response> {
    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON request body" }, { status: 400 });
    }

    if (!isRecord(payload) || typeof payload.documentId !== "string") {
        return Response.json(
            { error: "A document ID is required" },
            { status: 400 }
        );
    }

    if (!isValidObjectId(payload.documentId)) {
        return Response.json({ error: "Invalid document ID" }, { status: 400 });
    }

    await connectDB();

    const document = await Doc.findOne({
        _id: payload.documentId,
        userId,
        status: "ready",
    });
    if (!document) {
        return Response.json(
            { error: "Document not found or not ready" },
            { status: 404 }
        );
    }

    const conversation = await Conversation.create({
        userId,
        documentId: document._id,
        documentName: document.filename,
        title: "New chat",
        messageCountsInitialized: true,
    });

    return Response.json(
        {
            id: conversation._id.toString(),
            title: conversation.title,
            documentId: document._id.toString(),
            documentName: document.filename,
            documentAvailable: true,
            documentExists: true,
        },
        { status: 201 }
    );
}

export async function listChatsController(userId: string): Promise<Response> {
    await connectDB();

    const conversations = await Conversation.find({ userId })
        .sort({ lastMessageAt: -1, createdAt: -1 })
        .lean();

    const documentIds = conversations.map(
        (conversation) => conversation.documentId
    );
    const documents = await Doc.find({
        _id: { $in: documentIds },
        userId,
    })
        .select("_id filename status sizeBytes pageCount")
        .lean();
    const documentsById = new Map(
        documents.map((document) => [document._id.toString(), document])
    );

    return Response.json({
        chats: conversations.map((conversation) => {
            const documentId = conversation.documentId.toString();
            const document = documentsById.get(documentId);
            const documentName =
                document?.filename ?? conversation.documentName ?? "Deleted PDF";

            return {
                id: conversation._id.toString(),
                title: conversation.title || documentName,
                documentId,
                documentName,
                documentAvailable: document?.status === "ready",
                documentExists: Boolean(document),
                updatedAt: conversation.lastMessageAt ?? conversation.createdAt,
            };
        }),
    });
}

export async function getChatController(
    userId: string,
    conversationId: string
): Promise<Response> {
    if (!isValidObjectId(conversationId)) {
        return Response.json(
            { error: "Invalid conversation ID" },
            { status: 400 }
        );
    }

    await connectDB();

    const conversation = await Conversation.findOne({
        _id: conversationId,
        userId,
    }).lean();
    if (!conversation) {
        return Response.json({ error: "Chat not found" }, { status: 404 });
    }

    const [document, messages] = await Promise.all([
        Doc.findOne({
            _id: conversation.documentId,
            userId,
        })
            .select("_id filename status sizeBytes pageCount")
            .lean(),
        Message.find({
            conversationId: conversation._id,
            userId,
        })
            .sort({ createdAt: 1, _id: 1 })
            .lean(),
    ]);

    const documentName =
        document?.filename ?? conversation.documentName ?? "Deleted PDF";

    return Response.json({
        id: conversation._id.toString(),
        title: conversation.title || documentName,
        documentId: conversation.documentId.toString(),
        documentName,
        documentAvailable: document?.status === "ready",
        documentExists: Boolean(document),
        document: document
            ? {
                  id: document._id.toString(),
                  filename: document.filename,
                  sizeBytes: document.sizeBytes,
                  pageCount: document.pageCount,
                  status: document.status,
              }
            : null,
        messages: messages.map((message) => ({
            id: message._id.toString(),
            role: message.role,
            content: message.content,
            citedPages: message.citedPages,
            createdAt: message.createdAt,
        })),
    });
}

export async function deleteChatController(
    userId: string,
    conversationId: string
): Promise<Response> {
    if (!isValidObjectId(conversationId)) {
        return Response.json(
            { error: "Invalid conversation ID" },
            { status: 400 }
        );
    }

    await connectDB();

    const conversation = await Conversation.findOne({
        _id: conversationId,
        userId,
    }).select("_id");
    if (!conversation) {
        return Response.json({ error: "Chat not found" }, { status: 404 });
    }

    try {
        await Message.deleteMany({
            conversationId: conversation._id,
            userId,
        });
        const result = await Conversation.deleteOne({
            _id: conversation._id,
            userId,
        });
        if (result.deletedCount !== 1) {
            throw new Error("Could not remove the chat record");
        }
    } catch (error) {
        console.error("Failed to delete chat history", error);
        return Response.json(
            { error: "Could not delete the chat history" },
            { status: 500 }
        );
    }

    return Response.json({ message: "Chat history deleted" });
}
