import { auth } from "@clerk/nextjs/server";
import { deleteDocumentController } from "@/controllers/documents.controller";

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ documentId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { documentId } = await params;
        return await deleteDocumentController(userId, documentId);
    } catch (error) {
        console.error("Unhandled document deletion error", error);
        return Response.json(
            { error: "The document could not be deleted." },
            { status: 500 }
        );
    }
}
