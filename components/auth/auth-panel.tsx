import Link from "next/link";
import type { ReactNode } from "react";

type AuthPanelProps = {
  title: string;
  description: string;
  alternateHref: string;
  alternateLabel: string;
  alternateText: string;
  children: ReactNode;
};

export function AuthPanel({
  title,
  description,
  alternateHref,
  alternateLabel,
  alternateText,
  children,
}: AuthPanelProps) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-linen px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-sandstone bg-cream p-7 shadow-sm sm:p-9">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-clay">
            Kura
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-charcoal">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate">{description}</p>
        </div>
        {children}
        <p className="mt-7 border-t border-sandstone pt-5 text-center text-sm text-slate">
          {alternateText}{" "}
          <Link
            href={alternateHref}
            className="font-medium text-clay underline-offset-4 hover:underline"
          >
            {alternateLabel}
          </Link>
        </p>
      </section>
    </main>
  );
}
