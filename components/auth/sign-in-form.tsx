"use client";

import { Button } from "@/components/ui/button";
import { getPostAuthPath } from "@/components/auth/post-auth-redirect";
import { useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function SignInForm() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const isBusy = fetchStatus === "fetching" || googleLoading;

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const { error: createError } = await signIn.create({
      identifier: email.trim(),
    });
    if (createError) {
      setErrorMessage(createError.message);
      return;
    }

    const { error } = await signIn.emailCode.sendCode();
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setStep("code");
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const { error } = await signIn.emailCode.verifyCode({ code: code.trim() });
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (signIn.status !== "complete") {
      setErrorMessage(
        "This sign-in needs another verification step. Try Google sign-in or contact support.",
      );
      return;
    }

    const { error: finalizeError } = await signIn.finalize({
      navigate: ({ decorateUrl }) => {
        const url = decorateUrl(getPostAuthPath());
        if (url.startsWith("http")) {
          window.location.assign(url);
        } else {
          router.replace(url);
        }
      },
    });
    if (finalizeError) {
      setErrorMessage(finalizeError.message);
    }
  }

  async function signInWithGoogle() {
    setErrorMessage(null);
    setGoogleLoading(true);

    const { error } = await signIn.sso({
      strategy: "oauth_google",
      redirectUrl: getPostAuthPath(),
      redirectCallbackUrl: "/sso-callback",
    });
    if (error) {
      setErrorMessage(error.message);
      setGoogleLoading(false);
    }
  }

  async function changeEmail() {
    await signIn.reset();
    setStep("email");
    setCode("");
    setErrorMessage(null);
  }

  return (
    <div className="space-y-4">
      {step === "email" ? (
        <>
          <form onSubmit={sendCode} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="sign-in-email"
                className="text-sm font-medium text-charcoal"
              >
                Email address
              </label>
              <input
                id="sign-in-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11 w-full rounded-xl border border-sandstone bg-cream px-3 text-charcoal outline-none transition focus-visible:ring-2 focus-visible:ring-clay/40"
                placeholder="you@example.com"
              />
            </div>
            <Button type="submit" className="h-11 w-full" disabled={isBusy}>
              {fetchStatus === "fetching" ? "Sending code..." : "Continue with email"}
            </Button>
          </form>

          <div className="flex items-center gap-3 text-xs text-slate">
            <span className="h-px flex-1 bg-sandstone" />
            <span>OR</span>
            <span className="h-px flex-1 bg-sandstone" />
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-11 w-full border-sandstone bg-cream text-charcoal hover:bg-putty"
            disabled={isBusy}
            onClick={signInWithGoogle}
          >
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </Button>
          <p className="text-center text-xs leading-5 text-slate">
            We&apos;ll email you a one-time code. No password needed.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm leading-6 text-slate">
            Enter the verification code sent to{" "}
            <span className="font-medium text-charcoal">{email}</span>.
          </p>
          <form onSubmit={verifyCode} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="sign-in-code"
                className="text-sm font-medium text-charcoal"
              >
                Verification code
              </label>
              <input
                id="sign-in-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="h-11 w-full rounded-xl border border-sandstone bg-cream px-3 text-charcoal outline-none transition focus-visible:ring-2 focus-visible:ring-clay/40"
                placeholder="Enter your code"
              />
            </div>
            <Button type="submit" className="h-11 w-full" disabled={isBusy}>
              {fetchStatus === "fetching" ? "Verifying..." : "Verify and sign in"}
            </Button>
          </form>
          <div className="flex justify-between text-sm">
            <button
              type="button"
              className="font-medium text-clay hover:underline"
              disabled={isBusy}
              onClick={async () => {
                setErrorMessage(null);
                const { error } = await signIn.emailCode.sendCode();
                if (error) setErrorMessage(error.message);
              }}
            >
              Resend code
            </button>
            <button
              type="button"
              className="text-slate hover:text-charcoal"
              disabled={isBusy}
              onClick={changeEmail}
            >
              Change email
            </button>
          </div>
        </>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl bg-putty px-3 py-2 text-sm text-charcoal"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
