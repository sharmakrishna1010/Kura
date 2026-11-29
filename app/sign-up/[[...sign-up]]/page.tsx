import { AuthPanel } from "@/components/auth/auth-panel";
import { SignUpForm } from "@/components/auth/sign-up-form";

export default function SignUpPage() {
  return (
    <AuthPanel
      title="Create your account"
      description="Get started with a secure Kura account."
      alternateHref="/sign-in"
      alternateLabel="Sign in"
      alternateText="Already have an account?"
    >
      <SignUpForm />
    </AuthPanel>
  );
}
