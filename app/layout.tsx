import { ClerkProvider, Show, UserButton } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kura - Chat with your PDFs",
  description: "Upload a PDF. Ask it anything. Get answers with page citations.",
  icons: {
    icon: "/kura-icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider appearance={{ theme: shadcn }}>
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
          <div className="flex flex-1 flex-col">{children}</div>
        </ClerkProvider>
      </body>
    </html>
  );
}