import { auth } from "@clerk/nextjs/server";
import { chatWithDocumentController } from "@/controllers/chat.controller";

export async function POST(
    request: Request,
    { params }: { params: Promise<{ documentId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { documentId } = await params;
        return await chatWithDocumentController(request, userId, documentId);
    } catch (error) {
        const statusCode =
            typeof error === "object" &&
            error !== null &&
            "statusCode" in error &&
            typeof error.statusCode === "number"
                ? error.statusCode
                : undefined;
        console.error("Unhandled document chat error", {
            errorName: error instanceof Error ? error.name : "UnknownError",
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
            statusCode,
        });
        return Response.json(
            { error: "The chat service encountered an unexpected error." },
            { status: 500 }
        );
    }
}
