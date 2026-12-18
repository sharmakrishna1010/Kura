import { auth } from "@clerk/nextjs/server";
import { ArrowRight, BookOpenText, FileText, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Kura — Chat with your PDFs",
  description:
    "Turn your PDFs into thoughtful conversations. Ask questions, explore key ideas, and get answers grounded in cited pages.",
  keywords: [
    "PDF chat",
    "AI PDF reader",
    "document question answering",
    "PDF citations",
  ],
};

const steps = [
  {
    number: "01",
    title: "Bring a PDF",
    description:
      "Upload a document to create a searchable reading map for your account.",
    icon: FileText,
  },
  {
    number: "02",
    title: "Ask naturally",
    description:
      "Start a conversation, explore an idea, or ask for a focused summary.",
    icon: BookOpenText,
  },
  {
    number: "03",
    title: "Follow the source",
    description:
      "Answers include page references so you can go back to the original text.",
    icon: Sparkles,
  },
];

export default async function Home() {
  const { isAuthenticated } = await auth();
  if (isAuthenticated) {
    redirect("/workspace");
  }

  return (
    <main className="flex-1 bg-linen text-charcoal">
      <section className="relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[520px] rounded-full bg-sage/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 size-[520px] rounded-full bg-putty/80 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.02fr_0.98fr]">
          <div className="max-w-2xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-sandstone bg-cream/80 px-3.5 py-2 text-xs font-medium text-slate shadow-sm">
              <span className="size-2 rounded-full bg-[#66816a]" />
              A calmer way to work with documents
            </p>
            <h1 className="font-heading text-5xl leading-[1.05] font-semibold tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Make room for a better kind of reading.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate sm:text-lg sm:leading-8">
              Talk with your PDFs, uncover the ideas that matter, and follow
              every answer back to its page.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/workspace"
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-charcoal px-7 text-base font-semibold text-cream shadow-lg shadow-charcoal/10 transition hover:-translate-y-0.5 hover:bg-charcoal/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay"
              >
                Try Kura now
                <ArrowRight size={18} />
              </Link>
              <Link
                href="#demo"
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-sandstone bg-cream/85 px-7 text-base font-semibold text-charcoal transition hover:-translate-y-0.5 hover:border-clay/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay"
              >
                See the demo
                <span aria-hidden="true">↓</span>
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate">
              Your documents and conversations stay in your private workspace.
            </p>
          </div>

          <div
            className="relative mx-auto w-full max-w-xl"
            aria-label="Preview of a PDF conversation in Kura"
          >
            <div className="absolute -left-5 top-14 h-4/5 w-2/3 -rotate-6 rounded-[28px] border border-white/60 bg-sage/80 shadow-xl" />
            <div className="absolute -right-3 bottom-8 h-4/5 w-2/3 rotate-6 rounded-[28px] border border-white/60 bg-putty shadow-xl" />
            <div className="relative grid min-h-[430px] grid-cols-[0.86fr_1.14fr] overflow-hidden rounded-[28px] border border-white/70 bg-cream shadow-[0_35px_90px_-45px_rgba(44,43,41,0.5)]">
              <div className="border-r border-sandstone/80 bg-[#f7f4ee] p-5 sm:p-7">
                <div className="mb-8 flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] text-slate uppercase">
                  <FileText size={14} className="text-clay" />
                  Your document
                </div>
                <div className="rounded-xl border border-sandstone bg-white p-4 shadow-sm">
                  <div className="mb-5 h-24 rounded-lg bg-gradient-to-br from-sage to-putty p-3">
                    <span className="rounded-full bg-white/70 px-2 py-1 text-[8px] font-semibold tracking-wider text-slate uppercase">
                      Reading notes
                    </span>
                  </div>
                  <p className="text-[9px] font-semibold tracking-[0.15em] text-clay uppercase">
                    Chapter 03
                  </p>
                  <p className="mt-2 text-sm leading-5 font-semibold">
                    Small ideas, lasting change
                  </p>
                  <div className="mt-4 space-y-2">
                    <span className="block h-1.5 rounded-full bg-putty" />
                    <span className="block h-1.5 w-5/6 rounded-full bg-putty" />
                    <span className="block h-1.5 w-4/6 rounded-full bg-putty" />
                    <span className="mt-3 block h-8 rounded-md bg-[#f3e5dc]" />
                    <span className="block h-1.5 rounded-full bg-putty" />
                    <span className="block h-1.5 w-4/5 rounded-full bg-putty" />
                  </div>
                </div>
                <p className="mt-4 text-center text-[10px] text-slate">
                  Page 12 of 48
                </p>
              </div>

              <div className="flex flex-col p-5 sm:p-7">
                <div className="flex items-center gap-2 border-b border-sandstone/70 pb-4">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-sage">
                    <Sparkles size={15} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Reading companion</p>
                    <p className="text-[10px] text-slate">Grounded in your PDF</p>
                  </div>
                </div>
                <div className="my-auto space-y-4 py-6">
                  <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-charcoal px-4 py-3 text-xs leading-5 text-cream">
                    What is the main idea in this chapter?
                  </div>
                  <div className="max-w-[95%] rounded-2xl rounded-bl-md border border-sandstone bg-white px-4 py-3 text-xs leading-5 text-charcoal shadow-sm">
                    <p>
                      The chapter argues that small, consistent choices can
                      shape lasting habits more effectively than occasional
                      bursts of effort.
                    </p>
                    <p className="mt-3 border-t border-sandstone pt-2 text-[10px] font-medium text-slate">
                      Source: Page 12
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-sandstone bg-white px-3 py-2.5 text-[10px] text-slate">
                  Ask about this PDF…
                  <span className="flex size-6 items-center justify-center rounded-lg bg-charcoal text-cream">
                    <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            </div>
            <p className="relative mt-5 text-center text-[10px] font-medium tracking-[0.16em] text-slate uppercase">
              A little more clarity, page by page
            </p>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="border-y border-sandstone/80 bg-cream/65 px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.18em] text-clay uppercase">
              Your ideas, in context
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              A simple path from document to understanding.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map(({ number, title, description, icon: Icon }) => (
              <article
                key={number}
                className="rounded-3xl border border-sandstone bg-cream p-6 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-widest text-slate">
                    {number}
                  </span>
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-sage text-charcoal">
                    <Icon size={18} />
                  </span>
                </div>
                <h3 className="mt-8 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-clay uppercase">
              A glimpse inside
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Not just an answer. A way back to the page.
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate">
              Kura searches the text in your PDF, uses the relevant passages to
              shape a response, and includes page references to help you verify
              what you read.
            </p>
            <Link
              href="/workspace"
              className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-clay px-6 text-sm font-semibold text-white transition hover:bg-clay/90"
            >
              Try it with your PDF
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-sandstone bg-cream shadow-[0_25px_70px_-45px_rgba(44,43,41,0.45)]">
            <div className="flex items-center justify-between border-b border-sandstone bg-[#f7f4ee] px-5 py-4 sm:px-7">
              <div>
                <p className="text-xs font-semibold">Sample conversation</p>
                <p className="mt-1 text-[10px] text-slate">
                  A preview · no account needed
                </p>
              </div>
              <span className="rounded-full bg-sage px-3 py-1.5 text-[10px] font-medium text-[#526b56]">
                Page-aware answers
              </span>
            </div>
            <div className="space-y-5 p-5 sm:p-8">
              <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-charcoal px-4 py-3 text-sm leading-6 text-cream">
                Which detail best supports the author&apos;s conclusion?
              </div>
              <div className="max-w-[94%] rounded-2xl rounded-bl-md border border-sandstone bg-white px-5 py-4 text-sm leading-7 text-charcoal">
                The strongest support is the comparison between gradual,
                repeatable practice and short-lived bursts of motivation. The
                author uses it to show why consistency matters more than
                intensity.
                <p className="mt-4 border-t border-sandstone pt-3 text-xs font-medium text-slate">
                  Cited source · Page 18
                </p>
              </div>
              <p className="text-center text-[10px] text-slate">
                Illustrative preview. Answers in your workspace are generated
                from your selected PDF.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[28px] bg-charcoal px-7 py-9 text-cream sm:flex-row sm:items-center sm:px-10 sm:py-11">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-sage uppercase">
              Ready when you are
            </p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              Bring a question. Leave with clarity.
            </h2>
          </div>
          <Link
            href="/workspace"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-cream px-6 text-sm font-semibold text-charcoal transition hover:bg-white"
          >
            Try Kura now
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
