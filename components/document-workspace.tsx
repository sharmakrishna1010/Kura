"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowUpRight,
  Check,
  FileCheck2,
  FileText,
  LockKeyhole,
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

type Phase = "empty" | "selected" | "uploading" | "ready";

type IndexedDocument = {
  documentId: string;
  pageCount: number;
  chunkCount: number;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citedPages: number[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChatResponse(
  value: unknown
): value is {
  userMessage: { id: string };
  assistantMessage: { id: string; content: string; citedPages: number[] };
} {
  if (!isRecord(value)) {
    return false;
  }

  const userMessage = value.userMessage;
  const assistantMessage = value.assistantMessage;
  return (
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

function formatFileSize(size: number): string {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("empty");
  const [indexedDocument, setIndexedDocument] =
    useState<IndexedDocument | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!file || !previewFrameRef.current) {
      return;
    }

    const url = URL.createObjectURL(file);
    previewFrameRef.current.src = url;

    return () => URL.revokeObjectURL(url);
  }, [file]);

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
    if (phase === "uploading" || isSending) {
      return;
    }

    if (!nextFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Choose a PDF file to continue.");
      return;
    }

    setError(null);
    setIndexedDocument(null);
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
    setIndexedDocument(null);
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

      setIndexedDocument({
        documentId: payload.documentId,
        pageCount: payload.pageCount,
        chunkCount: payload.chunkCount,
      });
      setPhase("ready");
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

    if (!indexedDocument || !message || isSending) {
      return;
    }

    setChatError(null);
    setIsSending(true);

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(indexedDocument.documentId)}/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        }
      );

      const responseText = await response.text();
      let payload: unknown;
      try {
        payload = JSON.parse(responseText);
      } catch {
        throw new Error(
          `The chat endpoint returned a non-JSON response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        const errorMessage =
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "Could not send your question.";
        throw new Error(errorMessage);
      }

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
      setQuestion("");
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

  const isReady = phase === "ready";

  return (
    <main className="flex flex-1 flex-col bg-linen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.2em] text-slate uppercase">
              Your reading room
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-charcoal sm:text-4xl">
              Make space for better questions.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate">
              Bring a PDF. Kura will make it easier to explore, one page at a
              time.
            </p>
          </div>
          <div className="hidden items-center gap-2 pb-1 text-xs text-slate sm:flex">
            <span className="size-2 rounded-full bg-[#7b927d]" />
            A quieter way to work with your documents
          </div>
        </div>

        <div className="grid flex-1 gap-4 xl:min-h-[680px] xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.75fr)]">
          <section className="flex min-h-[620px] min-w-0 flex-col overflow-hidden rounded-[24px] border border-sandstone bg-cream shadow-[0_12px_40px_-32px_rgba(44,43,41,0.38)]">
            <div className="flex min-h-[82px] items-center justify-between gap-3 border-b border-sandstone px-5 sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sage text-charcoal">
                  <FileText size={19} strokeWidth={1.7} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-slate uppercase">
                    Document
                  </p>
                  <p className="truncate text-sm font-medium text-charcoal">
                    {file ? file.name : "Your PDF, in focus"}
                  </p>
                </div>
              </div>
              {file ? (
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={phase === "uploading" || isSending}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate transition hover:bg-putty hover:text-charcoal disabled:opacity-50"
                  aria-label="Remove selected PDF"
                >
                  <X size={14} />
                  <span className="hidden sm:inline">Remove</span>
                </button>
              ) : (
                <span className="rounded-full border border-sandstone px-3 py-1.5 text-[11px] text-slate">
                  PDF workspace
                </span>
              )}
            </div>

            <div
              className={`relative mx-3 my-3 flex min-h-[470px] flex-1 overflow-hidden rounded-[18px] bg-putty sm:mx-5 sm:my-5 ${
                isDragging ? "ring-2 ring-clay ring-offset-2" : ""
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                disabled={phase === "uploading"}
                className="sr-only"
                aria-label="Choose a PDF"
              />

              {file ? (
                <>
                  <iframe
                    ref={previewFrameRef}
                    title={`Preview of ${file.name}`}
                    className="h-full min-h-[470px] w-full flex-1 bg-putty"
                  />
                  {phase === "uploading" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-charcoal/35 p-6 backdrop-blur-[2px]">
                      <div className="flex items-center gap-3 rounded-2xl bg-cream px-5 py-4 text-sm font-medium text-charcoal shadow-lg">
                        <span className="size-4 animate-spin rounded-full border-2 border-clay/30 border-t-clay" />
                        Uploading and creating your reading map…
                      </div>
                    </div>
                  )}
                  {phase === "ready" && (
                    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/60 bg-cream/95 px-3 py-2 text-xs font-medium text-charcoal shadow-sm backdrop-blur">
                      <Check size={14} className="text-[#66816a]" />
                      Indexed and ready
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
                  <div className="flex w-full max-w-md flex-col items-center text-center">
                    <div className="relative mb-6 flex size-[76px] items-center justify-center rounded-[24px] border border-sandstone bg-cream text-clay shadow-sm">
                      <FileText size={30} strokeWidth={1.4} />
                      <span className="absolute -bottom-2 -right-2 flex size-8 items-center justify-center rounded-full border-4 border-putty bg-clay text-white">
                        <Upload size={13} />
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold tracking-tight text-charcoal">
                      {isDragging ? "Drop it right here" : "A good read starts here"}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-slate">
                      Choose a PDF and it will appear here, ready for a closer
                      look.
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-charcoal px-5 text-sm font-medium text-cream transition hover:bg-charcoal/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay"
                    >
                      <Upload size={16} />
                      Choose a PDF
                    </button>
                    <p className="mt-4 text-xs text-slate/80">
                      or drag and drop it into this space
                    </p>
                    <div className="mt-9 flex items-center gap-2 rounded-full border border-sandstone/80 bg-cream/70 px-3 py-2 text-[11px] text-slate">
                      <LockKeyhole size={13} />
                      Your document is only available to your account
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:pb-6">
              <div className="min-h-5 text-xs text-slate" aria-live="polite">
                {error ? (
                  <span className="text-red-700">{error}</span>
                ) : file ? (
                  <span>
                    {formatFileSize(file.size)}
                    {indexedDocument &&
                      ` · ${indexedDocument.pageCount} pages · ${indexedDocument.chunkCount} chunks`}
                  </span>
                ) : (
                  <span>PDF files only</span>
                )}
              </div>
              {file && (
                <button
                  type="button"
                  onClick={uploadFile}
                  disabled={phase === "uploading" || isReady}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-clay px-5 text-sm font-semibold text-white transition hover:bg-clay/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {phase === "ready" ? (
                    <>
                      <FileCheck2 size={16} />
                      Document ready
                    </>
                  ) : phase === "uploading" ? (
                    <>
                      <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Building your reading map
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Upload & index PDF
                      <ArrowUpRight size={15} />
                    </>
                  )}
                </button>
              )}
            </div>
          </section>

          <aside className="flex h-[75vh] min-h-[560px] max-h-[760px] flex-col overflow-hidden rounded-[24px] border border-sandstone bg-[#f0ede6] shadow-[0_12px_40px_-32px_rgba(44,43,41,0.38)] xl:h-[82vh] xl:min-h-[680px] xl:max-h-[820px]">
            <div className="flex min-h-[82px] items-center justify-between border-b border-sandstone px-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-cream text-charcoal">
                  <MessageCircle size={18} strokeWidth={1.7} />
                </div>
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-slate uppercase">
                    Conversation
                  </p>
                  <p className="text-sm font-medium text-charcoal">
                    {isReady ? "Ask your document" : "Your reading companion"}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium ${
                  isReady
                    ? "bg-[#e2e9e1] text-[#526b56]"
                    : "bg-putty text-slate"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    isReady ? "bg-[#66816a]" : "bg-slate/50"
                  }`}
                />
                {isReady ? "Document ready" : "Locked"}
              </span>
            </div>

            {isReady ? (
              <>
                <div
                  ref={chatScrollRef}
                  role="log"
                  aria-label="Conversation messages"
                  aria-live="polite"
                  className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain scroll-smooth px-5 py-6 sm:px-7"
                >
                  {chatMessages.length === 0 ? (
                    <div className="my-auto flex flex-col items-center justify-center py-8 text-center">
                      <div className="mb-5 flex size-14 items-center justify-center rounded-[20px] border border-sandstone bg-cream text-clay shadow-sm">
                        <Sparkles size={23} strokeWidth={1.5} />
                      </div>
                      <p className="text-[10px] font-semibold tracking-[0.2em] text-slate uppercase">
                        {file?.name}
                      </p>
                      <h2 className="mt-3 text-2xl font-semibold tracking-tight text-charcoal">
                        Your PDF is ready.
                      </h2>
                      <p className="mt-2 max-w-sm text-sm leading-6 text-slate">
                        Ask a question and Kura will look through{" "}
                        {indexedDocument?.chunkCount} sections across{" "}
                        {indexedDocument?.pageCount} pages.
                      </p>
                      <div className="mt-7 w-full max-w-sm rounded-2xl border border-sandstone/80 bg-cream/75 p-4 text-left">
                        <div className="flex items-center gap-2 text-xs font-semibold text-charcoal">
                          <Sparkles size={14} className="text-clay" />
                          Questions to explore
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {[
                            "Give me a summary",
                            "Find the key ideas",
                            "Explain a section",
                          ].map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => setQuestion(suggestion)}
                              className="rounded-full border border-sandstone bg-cream px-3 py-1.5 text-[11px] text-slate transition hover:border-clay/60 hover:text-charcoal"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-auto space-y-4">
                      {chatMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                            message.role === "user"
                              ? "ml-auto bg-charcoal text-cream"
                              : "mr-auto border border-sandstone bg-cream text-charcoal"
                          }`}
                        >
                          <p className="mb-1 text-[10px] font-semibold tracking-wide opacity-70 uppercase">
                            {message.role === "user" ? "You" : "Kura"}
                          </p>
                          <p className="whitespace-pre-wrap">{message.content}</p>
                          {message.role === "assistant" &&
                            message.citedPages.length > 0 && (
                              <p className="mt-2 border-t border-sandstone/70 pt-2 text-[10px] font-medium text-slate">
                                Sources: pages {message.citedPages.join(", ")}
                              </p>
                            )}
                        </div>
                      ))}
                    </div>
                  )}
                  {isSending && (
                    <div className="mt-4 mr-auto rounded-2xl border border-sandstone bg-cream px-4 py-3 text-xs text-slate">
                      Searching your PDF and thinking…
                    </div>
                  )}
                </div>
                <form
                  onSubmit={sendQuestion}
                  className="border-t border-sandstone p-4 sm:p-5"
                >
                  {chatError && (
                    <p className="mb-2 text-xs text-red-700" role="alert">
                      {chatError}
                    </p>
                  )}
                  <div className="rounded-2xl border border-sandstone bg-cream p-3 shadow-sm focus-within:border-clay/60">
                    <textarea
                      value={question}
                      onChange={(event) => setQuestion(event.currentTarget.value)}
                      disabled={isSending}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      maxLength={2000}
                      rows={2}
                      placeholder="Ask a question about your PDF…"
                      className="w-full resize-none bg-transparent px-1 py-1 text-sm text-charcoal outline-none placeholder:text-slate/70"
                      aria-label="Ask a question about your PDF"
                    />
                    <div className="flex items-center justify-between pt-2">
                      <span className="flex items-center gap-1.5 text-[10px] text-slate">
                        <Paperclip size={12} />
                        Grounded in this PDF
                      </span>
                      <button
                        type="submit"
                        disabled={!question.trim() || isSending}
                        aria-label="Send message"
                        className="flex size-9 items-center justify-center rounded-xl bg-charcoal text-cream transition hover:bg-charcoal/85 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isSending ? (
                          <span className="size-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" />
                        ) : (
                          <Send size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-center text-[10px] text-slate/80">
                    Enter to send · Shift + Enter for a new line
                  </p>
                </form>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center sm:px-10">
                <div className="relative mb-6 flex size-16 items-center justify-center rounded-[22px] border border-sandstone bg-cream text-slate shadow-sm">
                  <MessageCircle size={24} strokeWidth={1.5} />
                  <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-4 border-[#f0ede6] bg-putty text-slate">
                    <LockKeyhole size={11} />
                  </span>
                </div>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-slate uppercase">
                  A little anticipation
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-charcoal">
                  The conversation starts with a page.
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-slate">
                  Upload your PDF and let Kura organize its text. Once the
                  chunks are ready, this space will open up for your document.
                </p>
                <div className="mt-8 w-full max-w-xs space-y-3 text-left">
                  <div
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
                      phase === "uploading"
                        ? "border-clay/40 bg-cream text-charcoal"
                        : "border-sandstone/70 bg-cream/60 text-slate"
                    }`}
                  >
                    <span className="flex size-6 items-center justify-center rounded-full bg-putty">
                      <Upload size={12} />
                    </span>
                    Upload your document
                    {file && phase !== "uploading" && (
                      <Check size={14} className="ml-auto text-[#66816a]" />
                    )}
                  </div>
                  <div
                    className="flex items-center gap-3 rounded-xl border border-sandstone/70 bg-cream/60 px-4 py-3 text-xs text-slate"
                  >
                    <span className="flex size-6 items-center justify-center rounded-full bg-putty">
                      <Sparkles size={12} />
                    </span>
                    Create searchable chunks
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-sandstone/70 bg-cream/60 px-4 py-3 text-xs text-slate">
                    <span className="flex size-6 items-center justify-center rounded-full bg-putty">
                      <MessageCircle size={12} />
                    </span>
                    Open your conversation
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
