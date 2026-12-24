import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/profile";
  }
  return value;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code || request.nextUrl.searchParams.has("error")) {
    return NextResponse.redirect(new URL("/login?notice=verification-failed", request.url));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // The code only works in the browser that asked for it. By now Supabase has accepted the link itself,
      // so a new account opened on another device is confirmed and only needs a sign-in.
      const isReset = request.nextUrl.searchParams.get("next") === "/reset-password";
      return NextResponse.redirect(new URL(`/login?notice=${isReset ? "reset-other-browser" : "verified-sign-in"}`, request.url));
    }

    return NextResponse.redirect(new URL(safeNextPath(request.nextUrl.searchParams.get("next")), request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?notice=supabase-not-configured", request.url));
  }
}