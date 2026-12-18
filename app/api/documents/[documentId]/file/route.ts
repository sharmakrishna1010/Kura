import { auth } from "@clerk/nextjs/server";
import { getDocumentPdfController } from "@/controllers/documents.controller";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ documentId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { documentId } = await params;
        return await getDocumentPdfController(
            userId,
            documentId,
            request.headers.get("range")
        );
    } catch (error) {
        console.error("Unhandled PDF preview error", error);
        return Response.json(
            { error: "The PDF preview could not be loaded." },
            { status: 500 }
        );
    }
}
