import { auth } from "@clerk/nextjs/server";
import {
    createChatController,
    listChatsController,
} from "@/controllers/chats.controller";

export async function GET() {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        return await listChatsController(userId);
    } catch (error) {
        console.error("Unhandled chat list error", error);
        return Response.json(
            { error: "Chat history could not be loaded." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        return await createChatController(request, userId);
    } catch (error) {
        console.error("Unhandled new chat error", error);
        return Response.json(
            { error: "A new chat could not be created." },
            { status: 500 }
        );
    }
}
