"use client";

import { Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatPanel } from "./document-workspace/chat-panel";
import { PdfPanel } from "./document-workspace/pdf-panel";
import { useDocumentWorkspace } from "./document-workspace/use-document-workspace";
import { WorkspaceSidebar } from "./document-workspace/workspace-sidebar";

export default function DocumentWorkspace() {
  const workspace = useDocumentWorkspace();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSidebarOpen) {
      return;
    }

    const menuButton = menuButtonRef.current;
    const focusableElements = () =>
      sidebarRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
    focusableElements()?.[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsSidebarOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const elements = focusableElements();
      const firstElement = elements?.[0];
      const lastElement = elements?.[elements.length - 1];
      if (!firstElement || !lastElement) {
        return;
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      menuButton?.focus();
    };
  }, [isSidebarOpen]);

  return (
    <main className="flex flex-1 flex-col bg-linen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-start gap-3">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open PDFs and chat history"
              aria-expanded={isSidebarOpen}
              aria-controls="workspace-sidebar"
              className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-xl border border-sandstone bg-cream text-charcoal transition hover:bg-putty focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay xl:hidden"
            >
              <Menu size={19} />
            </button>
            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.2em] text-slate uppercase">
                Your reading room
              </p>
              <h1 className="sr-only font-heading text-3xl font-semibold tracking-tight text-charcoal sm:not-sr-only sm:block sm:text-4xl">
                Make space for better questions.
              </h1>
              <p className="sr-only mt-2 max-w-xl text-sm leading-6 text-slate sm:not-sr-only sm:block">
                Bring a PDF. Kura will make it easier to explore, one page at a
                time.
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 pb-1 text-xs text-slate sm:flex">
            <span className="size-2 rounded-full bg-[#7b927d]" />
            A quieter way to work with your documents
          </div>
        </header>

        <div className="grid flex-1 gap-4 xl:min-h-[680px] xl:grid-cols-[250px_minmax(0,1fr)]">
          {isSidebarOpen && (
            <button
              type="button"
              aria-label="Close PDFs and chat history"
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-charcoal/40 backdrop-blur-sm xl:hidden"
            />
          )}
          <div
            ref={sidebarRef}
            id="workspace-sidebar"
            className={`fixed inset-y-0 left-0 z-50 h-full w-[88vw] max-w-[340px] p-3 transition-transform duration-300 xl:static xl:z-auto xl:h-auto xl:w-auto xl:max-w-none xl:p-0 ${
              isSidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"
            } xl:visible xl:translate-x-0`}
          >
            <WorkspaceSidebar
              workspace={workspace}
              onNavigate={() => setIsSidebarOpen(false)}
            />
          </div>
          <div className="grid min-w-0 gap-4 xl:min-h-[680px] xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.75fr)]">
            <PdfPanel workspace={workspace} />
            <ChatPanel workspace={workspace} />
          </div>
        </div>
      </div>
    </main>
  );
}
