"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { getPostAuthPath } from "@/components/auth/post-auth-redirect";
import { useRouter } from "next/navigation";

export default function SSOCallbackPage() {
  const router = useRouter();

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-linen px-4 text-charcoal">
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => {
          const url = decorateUrl(getPostAuthPath());
          if (url.startsWith("http")) {
            window.location.assign(url);
          } else {
            router.replace(url);
          }
        }}
        navigateToSignIn={() => router.replace("/sign-in")}
        navigateToSignUp={() => router.replace("/sign-up")}
      />
      <p className="text-sm text-slate">Completing sign-in...</p>
    </main>
  );
}
