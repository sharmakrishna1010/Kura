import { Types } from "mongoose";
import { Chunk, Conversation, Doc } from "@/lib/models";
import { connectDB } from "@/lib/mongo";
import {
    deleteR2Object,
    getPdfFromR2,
    uploadPdfToR2,
} from "@/utils/r2-storage";
import { validatePdfUpload } from "@/utils/document-validation";
import { addTokens } from "@/utils/token-usage";
import { assertGoogleConfigured } from "@/utils/google-ai";
import { embedTextChunks } from "@/utils/google-embeddings";
import { chunkPages } from "@/utils/text-chunking";

const MAX_DOCUMENTS_PER_USER = 5;

export async function getDocumentPdfController(
    userId: string,
    documentId: string,
    range: string | null
): Promise<Response> {
    if (!Types.ObjectId.isValid(documentId)) {
        return Response.json({ error: "Invalid document ID" }, { status: 400 });
    }

    await connectDB();

    const document = await Doc.findOne({
        _id: documentId,
        userId,
        status: "ready",
    })
        .select("r2Key")
        .lean();
    if (!document) {
        return Response.json(
            { error: "Document not found or not ready" },
            { status: 404 }
        );
    }

    const storedPdf = await getPdfFromR2(document.r2Key, range ?? undefined);
    if (!storedPdf.Body) {
        throw new Error("The stored PDF has no response body");
    }

    const headers = new Headers({
        "Content-Type": "application/pdf",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Accept-Ranges": "bytes",
    });
    if (storedPdf.ContentLength !== undefined) {
        headers.set("Content-Length", String(storedPdf.ContentLength));
    }
    if (storedPdf.ContentRange) {
        headers.set("Content-Range", storedPdf.ContentRange);
    }

    return new Response(storedPdf.Body.transformToWebStream(), {
        status: storedPdf.ContentRange ? 206 : 200,
        headers,
    });
}

export async function listDocumentsController(userId: string): Promise<Response> {
    await connectDB();

    const documents = await Doc.find({ userId }).sort({ createdAt: -1 }).lean();
    const listedDocuments = await Promise.all(
        documents.map(async (document) => ({
            id: document._id.toString(),
            filename: document.filename,
            sizeBytes: document.sizeBytes,
            pageCount: document.pageCount,
            chunkCount: await Chunk.countDocuments({
                documentId: document._id,
                userId,
            }),
            status: document.status,
            createdAt: document.createdAt,
        }))
    );

    return Response.json({ documents: listedDocuments });
}

export async function deleteDocumentController(
    userId: string,
    documentId: string
): Promise<Response> {
    if (!Types.ObjectId.isValid(documentId)) {
        return Response.json({ error: "Invalid document ID" }, { status: 400 });
    }

    await connectDB();

    const document = await Doc.findOne({ _id: documentId, userId });
    if (!document) {
        return Response.json({ error: "Document not found" }, { status: 404 });
    }

    if (document.status === "processing") {
        return Response.json(
            { error: "Wait for PDF indexing to finish before deleting it" },
            { status: 409 }
        );
    }

    try {
        await Conversation.updateMany(
            {
                userId,
                documentId: document._id,
                documentName: { $exists: false },
            },
            { $set: { documentName: document.filename } }
        );
    } catch (error) {
        console.error("Failed to preserve the PDF name in chat history", error);
        return Response.json(
            { error: "Could not preserve chat history for this PDF" },
            { status: 500 }
        );
    }

    try {
        await deleteR2Object(document.r2Key);
    } catch (error) {
        console.error("Failed to delete PDF from R2", error);
        return Response.json(
            { error: "Could not delete the PDF from storage" },
            { status: 502 }
        );
    }

    try {
        await Chunk.deleteMany({ documentId: document._id, userId });
        const result = await Doc.deleteOne({ _id: document._id, userId });
        if (result.deletedCount !== 1) {
            throw new Error("Could not remove the document record");
        }
    } catch (error) {
        console.error("Failed to remove PDF records from MongoDB", error);
        return Response.json(
            {
                error:
                    "The PDF was removed from storage, but its database records could not be fully deleted. Please retry.",
            },
            { status: 500 }
        );
    }

    return Response.json({ message: "PDF and its embeddings were deleted" });
}

export async function uploadDocumentController(
    request: Request,
    userId: string
): Promise<Response> {
    const formData = await request.formData();
    const validation = await validatePdfUpload(formData.get("file"));

    if (!validation.ok) {
        return Response.json(
            { error: validation.error },
            { status: validation.status }
        );
    }

    const chunks = chunkPages(validation.pageTexts);
    if (chunks.length === 0) {
        return Response.json(
            { error: "The PDF has no text to embed" },
            { status: 422 }
        );
    }

    try {
        assertGoogleConfigured();
    } catch (error) {
        console.error("Google embedding service is not configured", error);
        return Response.json(
            {
                error: "Google Gemini is not configured. Set GEMINI_API_KEY in the server environment and restart the app.",
            },
            { status: 503 }
        );
    }

    await connectDB();
    const documentCount = await Doc.countDocuments({
        userId,
        status: { $ne: "failed" },
    });
    if (documentCount >= MAX_DOCUMENTS_PER_USER) {
        return Response.json(
            { error: `You can upload at most ${MAX_DOCUMENTS_PER_USER} documents` },
            { status: 409 }
        );
    }

    let r2Key: string;
    try {
        r2Key = await uploadPdfToR2(userId, validation.fileBytes);
    } catch (error) {
        console.error("Failed to upload PDF to R2", error);
        return Response.json({ error: "Could not store the PDF" }, { status: 502 });
    }

    let document;
    try {
        document = await Doc.create({
            userId,
            filename: validation.file.name,
            r2Key,
            sizeBytes: validation.file.size,
            pageCount: validation.pageCount,
            status: "processing",
        });
    } catch (error) {
        try {
            await deleteR2Object(r2Key);
        } catch (cleanupError) {
            console.error(
                "Failed to clean up R2 object after MongoDB error",
                cleanupError
            );
        }

        throw error;
    }

    const documentId = document._id.toString();
    const activeDocumentCount = await Doc.countDocuments({
        userId,
        status: { $ne: "failed" },
    });
    if (activeDocumentCount > MAX_DOCUMENTS_PER_USER) {
        try {
            const updateResult = await Doc.updateOne(
                { _id: document._id, userId },
                { status: "failed" }
            );
            if (updateResult.matchedCount !== 1) {
                throw new Error("Could not reject the over-limit document");
            }
            await deleteR2Object(r2Key);
        } catch (cleanupError) {
            console.error(
                "Failed to clean up PDF rejected by the upload limit",
                cleanupError
            );
            return Response.json(
                {
                    error:
                        "The upload limit was reached, but the rejected PDF could not be removed from storage.",
                },
                { status: 500 }
            );
        }

        return Response.json(
            { error: `You can upload at most ${MAX_DOCUMENTS_PER_USER} documents` },
            { status: 409 }
        );
    }

    try {
        const embeddingResult = await embedTextChunks(chunks);
        const chunkDocuments = chunks.map((chunk, index) => {
            const embedding = embeddingResult.embeddings[index];
            if (!embedding) {
                throw new Error("An embedding is missing for a text chunk");
            }

            return {
                documentId: document._id,
                userId,
                page: chunk.page,
                chunkIndex: chunk.chunkIndex,
                content: chunk.content,
                tokenCount: chunk.tokenCount,
                embedding,
            };
        });

        await Chunk.insertMany(chunkDocuments);
        await addTokens(userId, embeddingResult.tokensUsed);

        const updateResult = await Doc.updateOne(
            { _id: document._id, userId },
            { status: "ready" }
        );
        if (updateResult.matchedCount !== 1) {
            throw new Error("Could not mark the document as ready");
        }

        return Response.json(
            {
                message: "PDF uploaded and indexed successfully",
                documentId,
                status: "ready",
                pageCount: validation.pageCount,
                chunkCount: chunks.length,
                tokensUsed: embeddingResult.tokensUsed,
            },
            { status: 201 }
        );
    } catch (error) {
        const statusCode =
            typeof error === "object" &&
            error !== null &&
            "statusCode" in error &&
            typeof error.statusCode === "number"
                ? error.statusCode
                : undefined;
        console.error("Failed to embed uploaded PDF", {
            errorName: error instanceof Error ? error.name : "UnknownError",
            message: error instanceof Error ? error.message : "Unknown error",
            statusCode,
        });

        try {
            await Chunk.deleteMany({ documentId: document._id, userId });
            await Doc.updateOne(
                { _id: document._id, userId },
                { status: "failed" }
            );
        } catch (cleanupError) {
            console.error("Failed to mark document processing as failed", cleanupError);
            throw cleanupError;
        }

        return Response.json(
            {
                error: "PDF was uploaded but could not be indexed",
                documentId,
            },
            { status: 500 }
        );
    }
}
