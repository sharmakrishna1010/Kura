import { auth } from "@clerk/nextjs/server";
import {
    deleteChatController,
    getChatController,
} from "@/controllers/chats.controller";

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ conversationId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { conversationId } = await params;
        return await getChatController(userId, conversationId);
    } catch (error) {
        console.error("Unhandled chat history error", error);
        return Response.json(
            { error: "Chat history could not be loaded." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ conversationId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { conversationId } = await params;
        return await deleteChatController(userId, conversationId);
    } catch (error) {
        console.error("Unhandled chat deletion error", error);
        return Response.json(
            { error: "Chat history could not be deleted." },
            { status: 500 }
        );
    }
}
