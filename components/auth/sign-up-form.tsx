"use client";

import { Button } from "@/components/ui/button";
import { getPostAuthPath } from "@/components/auth/post-auth-redirect";
import { useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const editableRequirements = new Set([
  "first_name",
  "last_name",
  "legal_accepted",
]);

export function SignUpForm() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [showEmailEntry, setShowEmailEntry] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const isBusy = fetchStatus === "fetching" || googleLoading;
  const missingFields =
    signUp.status === "missing_requirements" ? signUp.missingFields : [];
  const unsupportedRequirements = missingFields.filter(
    (field) => !editableRequirements.has(field),
  );
  const isEmailUnverified =
    !showEmailEntry &&
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address");
  const needsAdditionalDetails =
    !showEmailEntry &&
    signUp.status === "missing_requirements" &&
    missingFields.length > 0 &&
    !isEmailUnverified;
  const needsRecovery =
    !showEmailEntry &&
    signUp.status === "missing_requirements" &&
    missingFields.length === 0 &&
    !isEmailUnverified;

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (showEmailEntry) {
      try {
        const { error } = await signUp.reset();
        if (error) {
          setErrorMessage(error.message);
          return;
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to reset the previous sign-up attempt.",
        );
        return;
      }
    }

    const { error: createError } = await signUp.create({
      emailAddress: email.trim(),
    });
    if (createError) {
      setErrorMessage(createError.message);
      return;
    }

    const { error } = await signUp.verifications.sendEmailCode();
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setShowEmailEntry(false);
    setStep("code");
  }

  async function finalizeSignUp() {
    const { error } = await signUp.finalize({
      navigate: ({ decorateUrl }) => {
        const url = decorateUrl(getPostAuthPath());
        if (url.startsWith("http")) {
          window.location.assign(url);
        } else {
          router.replace(url);
        }
      },
    });
    if (error) {
      setErrorMessage(error.message);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const { error } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeSignUp();
    } else if (signUp.status !== "missing_requirements") {
      setErrorMessage("Email verification did not complete. Please try again.");
    }
  }

  async function completeAdditionalDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (missingFields.length === 0) {
      setErrorMessage(
        "No additional account details are available to submit. Start over with your email.",
      );
      return;
    }

    if (unsupportedRequirements.length > 0) {
      setErrorMessage(
        `This account requires additional information that this form cannot collect: ${unsupportedRequirements.join(", ")}.`,
      );
      return;
    }

    if (missingFields.includes("legal_accepted") && !legalAccepted) {
      setErrorMessage("Please accept the required terms to continue.");
      return;
    }

    const { error } = await signUp.update({
      ...(missingFields.includes("first_name")
        ? { firstName: firstName.trim() }
        : {}),
      ...(missingFields.includes("last_name")
        ? { lastName: lastName.trim() }
        : {}),
      ...(missingFields.includes("legal_accepted") ? { legalAccepted } : {}),
    });
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeSignUp();
    } else {
      setErrorMessage(
        `More information is still required: ${signUp.missingFields.join(", ")}.`,
      );
    }
  }

  async function signUpWithGoogle() {
    setErrorMessage(null);
    setGoogleLoading(true);

    const { error } = await signUp.sso({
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
    setShowEmailEntry(true);
    setStep("email");
    setCode("");
    setErrorMessage(null);
    try {
      const { error } = await signUp.reset();
      if (error) setErrorMessage(error.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reset the previous sign-up attempt.",
      );
    }
  }

  async function startOver() {
    setShowEmailEntry(true);
    setEmail("");
    setCode("");
    setStep("email");
    setFirstName("");
    setLastName("");
    setLegalAccepted(false);
    setErrorMessage(null);
    try {
      const { error } = await signUp.reset();
      if (error) setErrorMessage(error.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reset the previous sign-up attempt.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div id="clerk-captcha" />
      {needsRecovery ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-slate">
            This sign-up attempt has no available details to complete. Start
            over to enter your email and request a new verification code.
          </p>
          <button
            type="button"
            className="h-11 w-full rounded-lg border border-sandstone bg-cream px-4 text-sm font-medium text-charcoal hover:bg-putty disabled:pointer-events-none disabled:opacity-50"
            disabled={isBusy}
            onClick={() => void startOver()}
          >
            Start over with email
          </button>
        </div>
      ) : needsAdditionalDetails ? (
        <form onSubmit={completeAdditionalDetails} className="space-y-4">
          <p className="text-sm leading-6 text-slate">
            Email verified for{" "}
            <span className="font-medium text-charcoal">
              {signUp.emailAddress || email}
            </span>
            . Complete the remaining account details.
          </p>
          {missingFields.includes("first_name") && (
            <div className="space-y-2">
              <label
                htmlFor="sign-up-first-name"
                className="text-sm font-medium text-charcoal"
              >
                First name
              </label>
              <input
                id="sign-up-first-name"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                className="h-11 w-full rounded-xl border border-sandstone bg-cream px-3 text-charcoal outline-none focus-visible:ring-2 focus-visible:ring-clay/40"
              />
            </div>
          )}
          {missingFields.includes("last_name") && (
            <div className="space-y-2">
              <label
                htmlFor="sign-up-last-name"
                className="text-sm font-medium text-charcoal"
              >
                Last name
              </label>
              <input
                id="sign-up-last-name"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                className="h-11 w-full rounded-xl border border-sandstone bg-cream px-3 text-charcoal outline-none focus-visible:ring-2 focus-visible:ring-clay/40"
              />
            </div>
          )}
          {missingFields.includes("legal_accepted") && (
            <label className="flex items-start gap-2 text-sm leading-5 text-charcoal">
              <input
                type="checkbox"
                required
                checked={legalAccepted}
                onChange={(event) => setLegalAccepted(event.target.checked)}
                className="mt-1 accent-clay"
              />
              I accept the required terms for creating a Kura account.
            </label>
          )}
          {unsupportedRequirements.length > 0 && (
            <p className="text-sm leading-5 text-slate">
              Additional requirements: {unsupportedRequirements.join(", ")}.
            </p>
          )}
          {unsupportedRequirements.length > 0 ? (
            <button
              type="button"
              className="h-11 w-full rounded-lg border border-sandstone bg-cream px-4 text-sm font-medium text-charcoal hover:bg-putty disabled:pointer-events-none disabled:opacity-50"
              disabled={isBusy}
              onClick={() => void startOver()}
            >
              Start over with email
            </button>
          ) : (
            <Button type="submit" className="h-11 w-full" disabled={isBusy}>
              {fetchStatus === "fetching" ? "Saving..." : "Complete sign-up"}
            </Button>
          )}
        </form>
      ) : step === "code" || isEmailUnverified ? (
        <>
          <p className="text-sm leading-6 text-slate">
            Enter the verification code sent to{" "}
            <span className="font-medium text-charcoal">
              {signUp.emailAddress || email}
            </span>
            .
          </p>
          <form onSubmit={verifyCode} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="sign-up-code"
                className="text-sm font-medium text-charcoal"
              >
                Verification code
              </label>
              <input
                id="sign-up-code"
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
              {fetchStatus === "fetching"
                ? "Verifying..."
                : "Verify and create account"}
            </Button>
          </form>
          <div className="flex justify-between text-sm">
            <button
              type="button"
              className="font-medium text-clay hover:underline"
              disabled={isBusy}
              onClick={async () => {
                setErrorMessage(null);
                const { error } =
                  await signUp.verifications.sendEmailCode();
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
      ) : (
        <>
          <form onSubmit={sendCode} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="sign-up-email"
                className="text-sm font-medium text-charcoal"
              >
                Email address
              </label>
              <input
                id="sign-up-email"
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
            onClick={signUpWithGoogle}
          >
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </Button>
          <p className="text-center text-xs leading-5 text-slate">
            Verify your email with a one-time code. No password needed.
          </p>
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
