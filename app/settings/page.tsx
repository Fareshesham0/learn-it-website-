import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings-client";
import { PageIntro } from "@/components/site-ui";
import { getCurrentUser } from "@/lib/supabase/session";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  let authenticated = false;
  try {
    const user = await getCurrentUser();
    authenticated = Boolean(user);
  } catch {
    authenticated = false;
  }

  return (
    <div className="page-main page-width">
      <PageIntro
        eyebrow="Settings"
        title="Make Learn It yours"
        description="Choose your default learning depth, preferred OS for shortcuts, and display theme."
      />
      <SettingsClient authenticated={authenticated} />
    </div>
  );
}