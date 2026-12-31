import Link from "next/link";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { MobileMenu } from "@/components/mobile-menu";
import { NavSearchTrigger } from "@/components/nav-search-trigger";
import { SignInLink } from "@/components/sign-in-link";
import { IconButton } from "@/components/site-ui";
import { getCurrentProfile, getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { getAuthenticatedUserXpSummary } from "@/lib/xp";

const links = [
  ["Learn", "/learn"],
  ["Explore", "/explore"],
  ["Fix", "/fix"],
  ["Build", "/build"],
  ["Shortcuts", "/shortcuts"],
] as const;

export async function Navbar() {
  let accountLabel: string | null = null;
  let accountLevel: number | null = null;

  try {
    const user = await getCurrentUser();

    if (user) {
      const supabase = await getRequestSupabase();
      const [profile, xpSummary] = await Promise.all([
        getCurrentProfile(),
        getAuthenticatedUserXpSummary(supabase),
      ]);
      const metadataName = user.user_metadata?.display_name;
      accountLabel = profile?.display_name?.trim()
        || (typeof metadataName === "string" ? metadataName.trim() : "")
        || "Profile";
      accountLevel = xpSummary.currentLevel;
    }
  } catch {
    accountLabel = null;
    accountLevel = null;
  }

  const accountText = accountLabel && accountLevel
    ? `${accountLabel} · Lv. ${accountLevel}`
    : accountLabel ?? "Sign in";

  return (
    <header className="site-header">
      <div className="navbar-wrap">
        <Link className="brand" href="/" aria-label="Learn It home">
          <Image src="/learn-it-mark.svg" width={36} height={36} alt="" className="brand-logo" />
          <span>Learn It</span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link key={label} href={href}>{label}</Link>
          ))}
          {accountLabel
            ? <Link className="nav-sign-in" href="/profile">{accountText}</Link>
            : <SignInLink className="nav-sign-in">{accountText}</SignInLink>}
        </nav>
        <div className="nav-actions">
          <NavSearchTrigger />
          {accountLabel ? (
            <IconButton icon={UserRound} label="Profile" href="/profile" className="profile-button" />
          ) : (
            <SignInLink className="icon-button profile-button" aria-label="Sign in" title="Sign in">
              <UserRound size={19} aria-hidden="true" />
            </SignInLink>
          )}
          <ThemeToggle />
          <MobileMenu>
            {links.map(([label, href]) => (
              <Link key={label} href={href}>{label}</Link>
            ))}
            {accountLabel ? <Link href="/profile">{accountText}</Link> : <SignInLink>{accountText}</SignInLink>}
            {!accountLabel && <Link href="/signup">Create account</Link>}
            <Link href="/settings">Settings</Link>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
