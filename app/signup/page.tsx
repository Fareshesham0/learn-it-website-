import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPageFrame } from "@/components/auth-page-frame";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <AuthPageFrame eyebrow="Create your account" title="A little more personal" description="Create an account to see your profile and choose your preferred learning depth.">
      <AuthForm variant="signup" next={next ? safeNextPath(next) : undefined} />
    </AuthPageFrame>
  );
}