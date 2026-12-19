"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import { Plus, Trash2, Upload, X } from "lucide-react";
import type { useDocumentWorkspace } from "./use-document-workspace";

type WorkspaceState = ReturnType<typeof useDocumentWorkspace>;

export function WorkspaceSidebar({
  workspace,
  onNavigate,
}: {
  workspace: WorkspaceState;
  onNavigate: () => void;
}) {
  const {
    phase,
    isSending,
    isStartingChat,
    loadingChatId,
    libraryError,
    storedDocuments,
    chatSummaries,
    isLibraryLoading,
    selectedChatId,
    deletingDocumentId,
    deletingChatId,
    startNewChat,
    startChatWithDocument,
    openSavedChat,
    deleteStoredDocument,
    deleteSavedChat,
  } = workspace;
  const { user } = useUser();

  async function deleteAccount() {
    if (!user) {
      window.alert("Your account is not ready yet. Please try again.");
      return;
    }

    if (
      !window.confirm(
        "Delete your account? You will be signed out and this cannot be undone."
      )
    ) {
      return;
    }

    try {
      await user.delete();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? `Could not delete your account: ${error.message}`
          : "Could not delete your account. Please try again."
      );
    }
  }

  return (
    <aside
      aria-label="PDFs and chat history"
      className="flex h-full min-w-0 flex-col gap-3 overflow-hidden rounded-[24px] border border-sandstone bg-cream p-3 shadow-[0_12px_40px_-32px_rgba(44,43,41,0.38)] xl:min-h-[680px]"
    >
      <div className="flex items-center justify-between px-1 xl:hidden">
        <p className="text-[10px] font-semibold tracking-[0.16em] text-slate uppercase">
          Your library
        </p>
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close PDFs and chat history"
          className="flex size-8 items-center justify-center rounded-lg text-slate transition hover:bg-putty hover:text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay"
        >
          <X size={16} />
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          startNewChat();
          onNavigate();
        }}
        disabled={
          phase === "uploading" ||
          isSending ||
          isStartingChat ||
          loadingChatId !== null
        }
        className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-charcoal px-4 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={16} />
        New chat
      </button>

      {libraryError && (
        <p
          className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          {libraryError}
        </p>
      )}

      <section className="min-w-0 rounded-2xl border border-sandstone/80 bg-[#f7f4ee] p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-[10px] font-semibold tracking-[0.16em] text-slate uppercase">
            Your PDFs
          </h2>
          <button
            type="button"
            onClick={() => {
              workspace.openFilePicker();
              onNavigate();
            }}
            disabled={
              phase === "uploading" ||
              isSending ||
              loadingChatId !== null
            }
            aria-label="Upload a PDF"
            title="Upload a PDF"
            className="flex size-7 items-center justify-center rounded-lg text-slate transition hover:bg-cream hover:text-charcoal disabled:opacity-40"
          >
            <Upload size={14} />
          </button>
        </div>
        <div className="max-h-56 space-y-1 overflow-y-auto overscroll-contain">
          {isLibraryLoading ? (
            <p className="px-2 py-3 text-xs text-slate">Loading PDFs…</p>
          ) : storedDocuments.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-5 text-slate">
              Upload a PDF to start a chat.
            </p>
          ) : (
            storedDocuments.map((document) => (
              <div
                key={document.id}
                className="flex min-w-0 items-center gap-1 rounded-xl p-1 transition hover:bg-cream"
              >
                <button
                  type="button"
                  onClick={() => {
                    void startChatWithDocument(document);
                    onNavigate();
                  }}
                  disabled={
                    document.status !== "ready" ||
                    phase === "uploading" ||
                    isSending ||
                    isStartingChat ||
                    loadingChatId !== null
                  }
                  className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left disabled:cursor-not-allowed disabled:opacity-50"
                  title={
                    document.status === "ready"
                      ? `Start a new chat with ${document.filename}`
                      : `PDF status: ${document.status}`
                  }
                >
                  <span className="block truncate text-xs font-medium text-charcoal">
                    {document.filename}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-slate">
                    {document.status === "ready"
                      ? `${document.pageCount} pages · Chat with PDF`
                      : document.status}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void deleteStoredDocument(document)}
                  disabled={
                    document.status === "processing" ||
                    deletingDocumentId === document.id ||
                    isSending ||
                    phase === "uploading" ||
                    loadingChatId !== null
                  }
                  aria-label={`Delete ${document.filename}`}
                  title="Delete PDF and embeddings"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deletingDocumentId === document.id ? (
                    <span className="size-3.5 animate-spin rounded-full border-2 border-slate/30 border-t-slate" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-sandstone/80 bg-[#f7f4ee] p-3">
        <h2 className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate uppercase">
          Chat history
        </h2>
        <div className="max-h-72 min-h-20 space-y-1 overflow-y-auto overscroll-contain xl:max-h-none">
          {isLibraryLoading ? (
            <p className="px-2 py-3 text-xs text-slate">Loading chats…</p>
          ) : chatSummaries.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-5 text-slate">
              Your conversations will appear here.
            </p>
          ) : (
            chatSummaries.map((chat) => (
              <div
                key={chat.id}
                className={`flex min-w-0 items-center gap-1 rounded-xl p-1 ${
                  selectedChatId === chat.id
                    ? "bg-cream shadow-sm"
                    : "hover:bg-cream"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    void openSavedChat(chat);
                    onNavigate();
                  }}
                  disabled={
                    loadingChatId !== null ||
                    deletingChatId !== null ||
                    isSending ||
                    isStartingChat ||
                    phase === "uploading"
                  }
                  className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="block truncate text-xs font-medium text-charcoal">
                    {loadingChatId === chat.id ? "Loading chat…" : chat.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-slate">
                    {chat.documentName}
                    {!chat.documentExists
                      ? " · PDF deleted"
                      : !chat.documentAvailable
                        ? " · PDF unavailable"
                        : ""}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void deleteSavedChat(chat)}
                  disabled={
                    deletingChatId === chat.id ||
                    isSending ||
                    isStartingChat ||
                    phase === "uploading"
                  }
                  aria-label={`Delete chat ${chat.title}`}
                  title="Delete chat history"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deletingChatId === chat.id ? (
                    <span className="size-3.5 animate-spin rounded-full border-2 border-slate/30 border-t-slate" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </section>
      <div className="flex shrink-0 items-center border-t border-sandstone px-2 pt-3">
        <UserButton
          showName
          customMenuItems={[{ label: "Delete account", onClick: deleteAccount }]}
        />
      </div>
    </aside>
  );
}
