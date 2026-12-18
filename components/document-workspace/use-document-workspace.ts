"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { MAX_MESSAGE_CHARACTERS } from "@/utils/message-limits";
import {
  type ActiveDocument,
  type ChatMessage,
  type ChatSummary,
  type Phase,
  type StoredDocument,
  fetchWorkspaceLists,
  isChatDetails,
  isChatResponse,
  isRecord,
  readApiPayload,
} from "./workspace-utils";

export function useDocumentWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [activeDocument, setActiveDocument] =
    useState<ActiveDocument | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [storedDocuments, setStoredDocuments] = useState<StoredDocument[]>([]);
  const [chatSummaries, setChatSummaries] = useState<ChatSummary[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(null);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(
    null
  );
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const userMessageCount = chatMessages.filter(
    (message) => message.role === "user"
  ).length;
  const assistantMessageCount = chatMessages.filter(
    (message) => message.role === "assistant"
  ).length;
  const messageLimitReached =
    userMessageCount >= 50 || assistantMessageCount >= 50;

  const refreshWorkspaceLists = useCallback(async () => {
    try {
      const lists = await fetchWorkspaceLists();
      setStoredDocuments(lists.documents);
      setChatSummaries(lists.chats);
      setLibraryError(null);
    } catch (loadError) {
      setLibraryError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load your PDFs and chat history."
      );
    } finally {
      setIsLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!file || !previewFrameRef.current) {
      return;
    }

    const url = URL.createObjectURL(file);
    previewFrameRef.current.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    let isCurrent = true;

    async function loadWorkspaceLists() {
      try {
        const lists = await fetchWorkspaceLists();
        if (isCurrent) {
          setStoredDocuments(lists.documents);
          setChatSummaries(lists.chats);
          setLibraryError(null);
        }
      } catch (loadError) {
        if (isCurrent) {
          setLibraryError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your PDFs and chat history."
          );
        }
      } finally {
        if (isCurrent) {
          setIsLibraryLoading(false);
        }
      }
    }

    void loadWorkspaceLists();
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    const chatScrollContainer = chatScrollRef.current;
    if (!chatScrollContainer) {
      return;
    }

    chatScrollContainer.scrollTo({
      top: chatScrollContainer.scrollHeight,
      behavior: "smooth",
    });
  }, [chatMessages, isSending]);

  function selectFile(nextFile: File) {
    if (phase === "uploading" || isSending || loadingChatId !== null) {
      return;
    }

    if (!nextFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Choose a PDF file to continue.");
      return;
    }

    setError(null);
    setActiveDocument(null);
    setSelectedChatId(null);
    setChatMessages([]);
    setQuestion("");
    setChatError(null);
    setFile(nextFile);
    setPhase("selected");
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.currentTarget.files?.[0];
    if (selectedFile) {
      selectFile(selectedFile);
    }
    event.currentTarget.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      selectFile(droppedFile);
    }
  }

  function clearFile() {
    if (phase === "uploading" || isSending) {
      return;
    }

    setFile(null);
    setActiveDocument(null);
    setSelectedChatId(null);
    setChatMessages([]);
    setQuestion("");
    setChatError(null);
    setError(null);
    setPhase("empty");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function uploadFile() {
    if (!file || phase === "uploading") {
      return;
    }

    setError(null);
    setPhase("uploading");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const responseText = await response.text();
      let payload: unknown;
      try {
        payload = JSON.parse(responseText);
      } catch {
        const contentType = response.headers.get("content-type") ?? "unknown";
        console.error("Document upload returned a non-JSON response", {
          status: response.status,
          redirected: response.redirected,
          contentType,
        });

        if (response.redirected) {
          throw new Error("Your session may have expired. Please sign in again.");
        }

        throw new Error(
          `The upload endpoint returned a non-JSON response (HTTP ${response.status}). Check the server logs for details.`
        );
      }

      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "The PDF could not be uploaded.";
        throw new Error(message);
      }

      if (
        !isRecord(payload) ||
        payload.status !== "ready" ||
        typeof payload.documentId !== "string" ||
        typeof payload.pageCount !== "number" ||
        typeof payload.chunkCount !== "number"
      ) {
        throw new Error("The server returned an unexpected upload result.");
      }

      setActiveDocument({
        documentId: payload.documentId,
        filename: file.name,
        sizeBytes: file.size,
        pageCount: payload.pageCount,
        chunkCount: payload.chunkCount,
        available: true,
        exists: true,
      });
      setSelectedChatId(null);
      setChatMessages([]);
      setPhase("ready");
      void refreshWorkspaceLists();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The PDF could not be uploaded. Please try again."
      );
      setPhase("selected");
    }
  }

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = question.trim();

    if (!activeDocument?.available || !message || isSending) {
      return;
    }

    if (message.length > MAX_MESSAGE_CHARACTERS) {
      setChatError(
        `A message cannot exceed ${MAX_MESSAGE_CHARACTERS} characters.`
      );
      return;
    }

    if (messageLimitReached) {
      setChatError(
        "This chat has reached its limit. Start a new chat to continue."
      );
      return;
    }

    setChatError(null);
    setIsSending(true);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(activeDocument.documentId)}/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            ...(selectedChatId ? { conversationId: selectedChatId } : {}),
          }),
        }
      );

      const payload = await readApiPayload(
        response,
        "Could not send your question."
      );

      if (!isChatResponse(payload)) {
        throw new Error("The chat service returned an unexpected response.");
      }

      setChatMessages((currentMessages) => [
        ...currentMessages,
        {
          id: payload.userMessage.id,
          role: "user",
          content: message,
          citedPages: [],
        },
        {
          id: payload.assistantMessage.id,
          role: "assistant",
          content: payload.assistantMessage.content,
          citedPages: payload.assistantMessage.citedPages,
        },
      ]);
      setSelectedChatId(payload.conversationId);
      setQuestion("");
      void refreshWorkspaceLists();
    } catch (sendError) {
      setChatError(
        sendError instanceof Error
          ? sendError.message
          : "Could not send your question. Please try again."
      );
    } finally {
      setIsSending(false);
    }
  }

  function startNewChat() {
    if (
      phase === "uploading" ||
      isSending ||
      isStartingChat ||
      loadingChatId !== null
    ) {
      return;
    }

    setFile(null);
    setActiveDocument(null);
    setSelectedChatId(null);
    setChatMessages([]);
    setQuestion("");
    setChatError(null);
    setError(null);
    setPhase("empty");
  }

  async function startChatWithDocument(document: StoredDocument) {
    if (
      document.status !== "ready" ||
      phase === "uploading" ||
      isSending ||
      isStartingChat ||
      loadingChatId !== null
    ) {
      return;
    }

    setIsStartingChat(true);
    setLibraryError(null);
    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: document.id }),
      });
      const payload = await readApiPayload(
        response,
        "Could not start a chat with this PDF."
      );
      if (
        !isRecord(payload) ||
        typeof payload.id !== "string" ||
        typeof payload.title !== "string" ||
        typeof payload.documentId !== "string" ||
        typeof payload.documentName !== "string" ||
        payload.documentAvailable !== true ||
        payload.documentExists !== true
      ) {
        throw new Error("The new chat service returned an unexpected response.");
      }

      setFile(null);
      setActiveDocument({
        documentId: payload.documentId,
        filename: payload.documentName,
        sizeBytes: document.sizeBytes,
        pageCount: document.pageCount,
        chunkCount: document.chunkCount,
        available: true,
        exists: true,
      });
      setSelectedChatId(payload.id);
      setChatMessages([]);
      setQuestion("");
      setChatError(null);
      setError(null);
      setPhase("ready");
      void refreshWorkspaceLists();
    } catch (startError) {
      setLibraryError(
        startError instanceof Error
          ? startError.message
          : "Could not start a chat with this PDF."
      );
    } finally {
      setIsStartingChat(false);
    }
  }

  async function openSavedChat(chat: ChatSummary) {
    if (
      phase === "uploading" ||
      isSending ||
      isStartingChat ||
      loadingChatId !== null
    ) {
      return;
    }

    setLoadingChatId(chat.id);
    setLibraryError(null);
    try {
      const response = await fetch(
        `/api/chats/${encodeURIComponent(chat.id)}`,
        { cache: "no-store" }
      );
      const payload = await readApiPayload(
        response,
        "Could not load this chat."
      );
      if (!isChatDetails(payload)) {
        throw new Error("The chat history returned an unexpected response.");
      }

      const storedDocument = storedDocuments.find(
        (document) => document.id === payload.documentId
      );
      setFile(null);
      setActiveDocument({
        documentId: payload.documentId,
        filename: payload.documentName,
        sizeBytes:
          payload.document?.sizeBytes ?? storedDocument?.sizeBytes,
        pageCount:
          payload.document?.pageCount ?? storedDocument?.pageCount ?? 0,
        chunkCount: storedDocument?.chunkCount ?? 0,
        available: payload.documentAvailable,
        exists: payload.documentExists,
      });
      setSelectedChatId(payload.id);
      setChatMessages(payload.messages);
      setQuestion("");
      setChatError(null);
      setError(null);
      setPhase("ready");
    } catch (loadError) {
      setLibraryError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load this chat."
      );
    } finally {
      setLoadingChatId(null);
    }
  }

  async function deleteStoredDocument(document: StoredDocument) {
    if (
      document.status === "processing" ||
      isSending ||
      phase === "uploading" ||
      isStartingChat ||
      loadingChatId !== null ||
      deletingDocumentId
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${document.filename}" and its stored PDF data? Existing chats will be kept, but you will not be able to ask new questions about this PDF.`
    );
    if (!confirmed) {
      return;
    }

    setDeletingDocumentId(document.id);
    setLibraryError(null);
    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(document.id)}`,
        { method: "DELETE" }
      );
      await readApiPayload(response, "Could not delete this PDF.");

      setStoredDocuments((currentDocuments) =>
        currentDocuments.filter((item) => item.id !== document.id)
      );
      setChatSummaries((currentChats) =>
        currentChats.map((chat) =>
          chat.documentId === document.id
            ? {
                ...chat,
                documentAvailable: false,
                documentExists: false,
              }
            : chat
        )
      );

      if (activeDocument?.documentId === document.id) {
        setFile(null);
        if (selectedChatId) {
          setActiveDocument((currentDocument) =>
            currentDocument
              ? { ...currentDocument, available: false, exists: false }
              : null
          );
        } else {
          setActiveDocument(null);
          setPhase("empty");
        }
      }
    } catch (deleteError) {
      setLibraryError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete this PDF."
      );
    } finally {
      setDeletingDocumentId(null);
    }
  }

  async function deleteSavedChat(chat: ChatSummary) {
    if (
      isSending ||
      phase === "uploading" ||
      isStartingChat ||
      loadingChatId !== null ||
      deletingChatId
    ) {
      return;
    }

    if (!window.confirm(`Delete "${chat.title}" and all of its messages?`)) {
      return;
    }

    setDeletingChatId(chat.id);
    setLibraryError(null);
    try {
      const response = await fetch(
        `/api/chats/${encodeURIComponent(chat.id)}`,
        { method: "DELETE" }
      );
      await readApiPayload(response, "Could not delete this chat.");

      setChatSummaries((currentChats) =>
        currentChats.filter((item) => item.id !== chat.id)
      );
      if (selectedChatId === chat.id) {
        setSelectedChatId(null);
        setChatMessages([]);
        setQuestion("");
        setChatError(null);
        if (!activeDocument?.available) {
          setActiveDocument(null);
          setPhase("empty");
        }
      }
    } catch (deleteError) {
      setLibraryError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete this chat."
      );
    } finally {
      setDeletingChatId(null);
    }
  }

  return {
    fileInputRef,
    previewFrameRef,
    chatScrollRef,
    file,
    phase,
    activeDocument,
    selectedChatId,
    storedDocuments,
    chatSummaries,
    chatMessages,
    question,
    isSending,
    chatError,
    libraryError,
    isLibraryLoading,
    loadingChatId,
    isStartingChat,
    deletingDocumentId,
    deletingChatId,
    error,
    isDragging,
    userMessageCount,
    assistantMessageCount,
    messageLimitReached,
    isReady: phase === "ready" && activeDocument !== null,
    setQuestion,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearFile,
    uploadFile,
    sendQuestion,
    startNewChat,
    startChatWithDocument,
    openSavedChat,
    deleteStoredDocument,
    deleteSavedChat,
  };
}
