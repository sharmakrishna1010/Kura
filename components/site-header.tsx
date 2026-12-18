"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

export function SiteHeader() {
  return (
    <Suspense fallback={null}>
      <SiteHeaderContent />
    </Suspense>
  );
}

function SiteHeaderContent() {
  const pathname = usePathname();
  if (pathname === "/workspace" || pathname.startsWith("/workspace/")) {
    return null;
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-sandstone bg-linen px-6">
      <Link
        href="/"
        className="text-xl font-semibold tracking-tight text-charcoal"
      >
        Kura
      </Link>
      <Suspense fallback={<div className="size-8" />}>
        <Show when="signed-in">
          <UserButton />
        </Show>
      </Suspense>
    </header>
  );
}
