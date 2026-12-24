import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPageFrame } from "@/components/auth-page-frame";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = { title: "Sign in" };

const notices: Record<string, { status: "error" | "success"; message: string }> = {
  "verification-failed": { status: "error", message: "That verification link is invalid or expired. Try creating an account again or request a fresh link." },
  "verified-sign-in": { status: "success", message: "Try signing in now. If you opened the link on a different device, your email is already confirmed." },
  "reset-other-browser": { status: "error", message: "That reset link has expired or was opened in a different browser. Choose \"Forgot password?\" and open the new link in the same browser." },
  "signout-failed": { status: "error", message: "We couldn't sign you out. Please try again." },
  "supabase-not-configured": { status: "error", message: "Signing in isn't available right now. Please try again later." },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; next?: string }>;
}) {
  const { notice, next } = await searchParams;
  return (
    <AuthPageFrame eyebrow="Welcome back" title="Sign in to Learn It" description="Use your email and password to open your profile.">
      <AuthForm variant="login" next={next ? safeNextPath(next) : undefined} notice={notice ? notices[notice] : undefined} />
    </AuthPageFrame>
  );
}