"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

/** Goes to sign-in and comes back to this page (or `returnTo`) afterwards. */
export function SignInLink({ returnTo, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { returnTo?: string }) {
  const here = usePathname();
  const target = returnTo ?? here;
  const plain = target === "/" || /^\/(login|signup|forgot-password|reset-password)/.test(target);
  return <Link {...props} href={plain ? "/login" : `/login?next=${encodeURIComponent(target)}`} />;
}
