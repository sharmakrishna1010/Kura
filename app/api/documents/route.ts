import { auth } from "@clerk/nextjs/server";
import { uploadDocumentController } from "@/controllers/documents.controller";

export async function POST(request: Request) {
    try {
        const { userId } = await auth();

        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        return await uploadDocumentController(request, userId);
    } catch (error) {
        console.error("Unhandled document upload error", error);
        return Response.json(
            { error: "The upload service encountered an unexpected error. Check the server logs." },
            { status: 500 }
        );
    }
}
