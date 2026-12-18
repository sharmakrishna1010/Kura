"use client";

import { ChatPanel } from "./document-workspace/chat-panel";
import { PdfPanel } from "./document-workspace/pdf-panel";
import { useDocumentWorkspace } from "./document-workspace/use-document-workspace";
import { WorkspaceSidebar } from "./document-workspace/workspace-sidebar";

export default function DocumentWorkspace() {
  const workspace = useDocumentWorkspace();

  return (
    <main className="flex flex-1 flex-col bg-linen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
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
        </header>

        <div className="grid flex-1 gap-4 xl:min-h-[680px] xl:grid-cols-[250px_minmax(0,1fr)]">
          <WorkspaceSidebar workspace={workspace} />
          <div className="grid min-w-0 gap-4 xl:min-h-[680px] xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.75fr)]">
            <PdfPanel workspace={workspace} />
            <ChatPanel workspace={workspace} />
          </div>
        </div>
      </div>
    </main>
  );
}
