"use client";

import { useEffect, useRef } from "react";
import {
  Check,
  LockKeyhole,
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  Upload,
} from "lucide-react";
import { MAX_MESSAGE_CHARACTERS } from "@/utils/message-limits";
import { MarkdownMessage } from "./markdown-message";
import type { useDocumentWorkspace } from "./use-document-workspace";

type WorkspaceState = ReturnType<typeof useDocumentWorkspace>;

export function ChatPanel({ workspace }: { workspace: WorkspaceState }) {
  const {
    activeDocument,
    selectedChatId,
    chatMessages,
    isReady,
    isSending,
    messageLimitReached,
    userMessageCount,
    assistantMessageCount,
    question,
    setQuestion,
    chatError,
    sendQuestion,
  } = workspace;
  const questionCharacterCount = question.length;
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [chatMessages, isSending]);

  return (
    <aside className="flex h-full min-h-0 max-h-none flex-col overflow-hidden bg-[#f0ede6] xl:h-[82vh] xl:min-h-[680px] xl:max-h-[820px] xl:rounded-[24px] xl:border xl:border-sandstone xl:shadow-[0_12px_40px_-32px_rgba(44,43,41,0.38)]">
      <div className="flex min-h-[68px] items-center justify-between gap-2 border-b border-sandstone px-3 sm:min-h-[82px] sm:px-5 xl:px-7">
        <div className="flex items-center gap-3">
          <div className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-cream text-charcoal sm:flex">
            <MessageCircle size={18} strokeWidth={1.7} />
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-slate uppercase">
              Conversation
            </p>
            <p className="text-sm font-medium text-charcoal">
              {activeDocument?.available
                ? "Ask your document"
                : selectedChatId
                  ? "Saved conversation"
                  : "Your reading companion"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (workspace.phase === "selected") {
              void workspace.uploadFile();
            } else {
              workspace.openFilePicker();
            }
          }}
          disabled={
            workspace.phase === "uploading" ||
            isSending ||
            workspace.loadingChatId !== null
          }
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-sandstone bg-cream px-3 text-[11px] font-medium text-charcoal transition hover:bg-putty disabled:cursor-not-allowed disabled:opacity-50 xl:hidden"
        >
          <Upload size={14} />
          {workspace.phase === "selected" ? "Upload & index" : "Upload PDF"}
        </button>
        <span
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium sm:inline-flex ${
            activeDocument?.available
              ? "bg-[#e2e9e1] text-[#526b56]"
              : "bg-putty text-slate"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              activeDocument?.available ? "bg-[#66816a]" : "bg-slate/50"
            }`}
          />
          {activeDocument?.available
            ? "PDF ready"
            : selectedChatId
              ? activeDocument?.exists
                ? "PDF unavailable"
                : "PDF deleted"
              : "Choose a PDF"}
        </span>
      </div>

      {workspace.error && (
        <p
          className="border-b border-sandstone px-4 py-2 text-xs text-red-700 xl:hidden"
          role="alert"
        >
          {workspace.error}
        </p>
      )}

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
                  {activeDocument?.filename}
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-charcoal">
                  {activeDocument?.available
                    ? "Your PDF is ready."
                    : activeDocument?.exists
                      ? "This PDF is unavailable."
                      : "This PDF was deleted."}
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate">
                  {activeDocument?.available
                    ? `Ask a question and Kura will look through ${activeDocument.chunkCount} sections across ${activeDocument.pageCount} pages.`
                    : activeDocument?.exists
                      ? "Your saved conversation remains available, but this PDF is not ready to search."
                      : "Your saved conversation remains available, but this PDF can no longer be searched."}
                </p>
                {activeDocument?.available && (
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
                )}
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
                    {message.role === "assistant" ? (
                      <MarkdownMessage content={message.content} />
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )}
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
          {activeDocument?.available ? (
            messageLimitReached ? (
              <div className="border-t border-sandstone p-4 text-center text-xs leading-5 text-slate sm:p-5">
                This chat has reached its limit of 50 messages from you and 50
                replies. Start a new chat to continue.
              </div>
            ) : (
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
                    maxLength={MAX_MESSAGE_CHARACTERS}
                    rows={2}
                    placeholder="Ask a question about your PDF…"
                    className="w-full resize-none bg-transparent px-1 py-1 text-sm text-charcoal outline-none placeholder:text-slate/70"
                    aria-label="Ask a question about your PDF"
                  />
                  <div className="flex items-center justify-between pt-2">
                    <span className="flex items-center gap-1.5 text-[10px] text-slate">
                      <Paperclip size={12} />
                      {userMessageCount}/50 from you ·{" "}
                      {assistantMessageCount}/50 replies ·{" "}
                      {questionCharacterCount}/{MAX_MESSAGE_CHARACTERS} chars
                    </span>
                    <button
                      type="submit"
                      disabled={
                        !question.trim() ||
                        questionCharacterCount > MAX_MESSAGE_CHARACTERS ||
                        isSending
                      }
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
                  Up to 50 messages from you and 50 replies per chat · Enter to
                  send · Shift + Enter for a new line
                </p>
              </form>
            )
          ) : (
            <div className="border-t border-sandstone p-4 text-center text-xs leading-5 text-slate sm:p-5">
              This chat is read-only because its PDF is unavailable. Select a
              ready PDF or upload one to start a new chat.
            </div>
          )}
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
            Upload your PDF and let Kura organize its text. Once the chunks are
            ready, this space will open up for your document.
          </p>
          <div className="mt-8 w-full max-w-xs space-y-3 text-left">
            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
                workspace.phase === "uploading"
                  ? "border-clay/40 bg-cream text-charcoal"
                  : "border-sandstone/70 bg-cream/60 text-slate"
              }`}
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-putty">
                <Upload size={12} />
              </span>
              Upload your document
              {workspace.file && workspace.phase !== "uploading" && (
                <Check size={14} className="ml-auto text-[#66816a]" />
              )}
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-sandstone/70 bg-cream/60 px-4 py-3 text-xs text-slate">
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
  );
}
