export type Phase = "empty" | "selected" | "uploading" | "ready";

export type ActiveDocument = {
  documentId: string;
  filename: string;
  sizeBytes?: number;
  pageCount: number;
  chunkCount: number;
  available: boolean;
  exists: boolean;
};

export type StoredDocument = {
  id: string;
  filename: string;
  sizeBytes: number;
  pageCount: number;
  chunkCount: number;
  status: "ready" | "processing" | "failed";
  createdAt: string;
};

export type ChatSummary = {
  id: string;
  title: string;
  documentId: string;
  documentName: string;
  documentAvailable: boolean;
  documentExists: boolean;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citedPages: number[];
};

export type ChatDetails = {
  id: string;
  title: string;
  documentId: string;
  documentName: string;
  documentAvailable: boolean;
  documentExists: boolean;
  document: {
    id: string;
    filename: string;
    sizeBytes: number;
    pageCount: number;
    status: string;
  } | null;
  messages: ChatMessage[];
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isStoredDocument(value: unknown): value is StoredDocument {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.filename === "string" &&
    typeof value.sizeBytes === "number" &&
    typeof value.pageCount === "number" &&
    typeof value.chunkCount === "number" &&
    (value.status === "ready" ||
      value.status === "processing" ||
      value.status === "failed") &&
    typeof value.createdAt === "string"
  );
}

export function isChatSummary(value: unknown): value is ChatSummary {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.documentId === "string" &&
    typeof value.documentName === "string" &&
    typeof value.documentAvailable === "boolean" &&
    typeof value.documentExists === "boolean"
  );
}

export function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string" &&
    Array.isArray(value.citedPages) &&
    value.citedPages.every((page) => typeof page === "number")
  );
}

export function isChatDetails(value: unknown): value is ChatDetails {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.documentId !== "string" ||
    typeof value.documentName !== "string" ||
    typeof value.documentAvailable !== "boolean" ||
    typeof value.documentExists !== "boolean" ||
    !Array.isArray(value.messages) ||
    !value.messages.every(isChatMessage)
  ) {
    return false;
  }

  const document = value.document;
  return (
    document === null ||
    (isRecord(document) &&
      typeof document.id === "string" &&
      typeof document.filename === "string" &&
      typeof document.sizeBytes === "number" &&
      typeof document.pageCount === "number" &&
      typeof document.status === "string")
  );
}

export function isChatResponse(
  value: unknown
): value is {
  conversationId: string;
  userMessage: { id: string };
  assistantMessage: { id: string; content: string; citedPages: number[] };
} {
  if (!isRecord(value)) {
    return false;
  }

  const userMessage = value.userMessage;
  const assistantMessage = value.assistantMessage;
  return (
    typeof value.conversationId === "string" &&
    isRecord(userMessage) &&
    typeof userMessage.id === "string" &&
    isRecord(assistantMessage) &&
    typeof assistantMessage.id === "string" &&
    typeof assistantMessage.content === "string" &&
    Array.isArray(assistantMessage.citedPages) &&
    assistantMessage.citedPages.every(
      (page): page is number => typeof page === "number"
    )
  );
}

export async function readApiPayload(
  response: Response,
  fallbackMessage: string
): Promise<unknown> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(
      `${fallbackMessage} The server returned an invalid response.`
    );
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : fallbackMessage;
    throw new Error(message);
  }

  return payload;
}

export async function fetchWorkspaceLists(): Promise<{
  documents: StoredDocument[];
  chats: ChatSummary[];
}> {
  const [documentsResponse, chatsResponse] = await Promise.all([
    fetch("/api/documents", { cache: "no-store" }),
    fetch("/api/chats", { cache: "no-store" }),
  ]);
  const [documentsPayload, chatsPayload] = await Promise.all([
    readApiPayload(documentsResponse, "Could not load your PDFs."),
    readApiPayload(chatsResponse, "Could not load your chat history."),
  ]);

  if (
    !isRecord(documentsPayload) ||
    !Array.isArray(documentsPayload.documents) ||
    !documentsPayload.documents.every(isStoredDocument) ||
    !isRecord(chatsPayload) ||
    !Array.isArray(chatsPayload.chats) ||
    !chatsPayload.chats.every(isChatSummary)
  ) {
    throw new Error("The library returned an unexpected response.");
  }

  return {
    documents: documentsPayload.documents,
    chats: chatsPayload.chats,
  };
}

export function formatFileSize(size: number): string {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
