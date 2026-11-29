import { AuthPanel } from "@/components/auth/auth-panel";
import { SignInForm } from "@/components/auth/sign-in-form";

export default function SignInPage() {
  return (
    <AuthPanel
      title="Welcome back"
      description="Sign in to continue to your documents and conversations."
      alternateHref="/sign-up"
      alternateLabel="Create an account"
      alternateText="New to Kura?"
    >
      <SignInForm />
    </AuthPanel>
  );
}
