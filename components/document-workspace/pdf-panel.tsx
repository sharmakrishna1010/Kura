"use client";

import {
  ArrowUpRight,
  Check,
  FileCheck2,
  FileText,
  LockKeyhole,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { formatFileSize } from "./workspace-utils";
import type { useDocumentWorkspace } from "./use-document-workspace";

type WorkspaceState = ReturnType<typeof useDocumentWorkspace>;

export function PdfPanel({ workspace }: { workspace: WorkspaceState }) {
  const {
    file,
    phase,
    activeDocument,
    isSending,
    isDragging,
    error,
    fileInputRef,
    previewFrameRef,
    isReady,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearFile,
    uploadFile,
  } = workspace;

  return (
    <section className="hidden min-h-[620px] min-w-0 flex-col overflow-hidden rounded-[24px] border border-sandstone bg-cream shadow-[0_12px_40px_-32px_rgba(44,43,41,0.38)] xl:flex">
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
              {file?.name ?? activeDocument?.filename ?? "Your PDF, in focus"}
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
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          disabled={phase === "uploading" || workspace.loadingChatId !== null}
          className="sr-only"
          aria-label="Choose a PDF"
        />

        {file || activeDocument?.available ? (
          <>
            <iframe
              ref={previewFrameRef}
              src={
                file || !activeDocument
                  ? undefined
                  : `/api/documents/${encodeURIComponent(activeDocument.documentId)}/file`
              }
              title={`Preview of ${file?.name ?? activeDocument?.filename ?? "PDF"}`}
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
        ) : activeDocument ? (
          <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
            <div className="flex w-full max-w-md flex-col items-center text-center">
              <div className="mb-6 flex size-[76px] items-center justify-center rounded-[24px] border border-sandstone bg-cream text-clay shadow-sm">
                {activeDocument.available ? (
                  <FileCheck2 size={30} strokeWidth={1.4} />
                ) : (
                  <LockKeyhole size={28} strokeWidth={1.4} />
                )}
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-charcoal">
                {activeDocument.available
                  ? "Saved PDF selected"
                  : activeDocument.exists
                    ? "PDF unavailable"
                    : "PDF removed"}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate">
                {activeDocument.available
                  ? "This PDF is stored in your library and ready to use in this conversation."
                  : activeDocument.exists
                    ? "This PDF is not ready to chat with. Its conversation history is still available."
                    : "This conversation is preserved, but its PDF and embeddings have been deleted."}
              </p>
            </div>
          </div>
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
                Choose a PDF and it will appear here, ready for a closer look.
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
          ) : activeDocument ? (
            <span>
              {activeDocument.sizeBytes
                ? `${formatFileSize(activeDocument.sizeBytes)} · `
                : ""}
              {activeDocument.pageCount > 0
                ? `${activeDocument.pageCount} pages · `
                : ""}
              {activeDocument.available
                ? `${activeDocument.chunkCount} chunks`
                : activeDocument.exists
                  ? "PDF unavailable"
                  : "PDF deleted · chat history retained"}
            </span>
          ) : file ? (
            <span>{formatFileSize(file.size)}</span>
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
  );
}
