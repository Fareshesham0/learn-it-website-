"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles, Stethoscope } from "lucide-react";
import { FixStudio, type FixGuideRow } from "@/components/fix-studio";
import { GuidedTroubleshooterPanel } from "@/components/pc-tools/guided-troubleshooter-panel";
import type { TroubleshootingSessionRecord } from "@/lib/pc-tools-types";

export function FixHubTabs({
  guides,
  initialQuery,
  initialSessions,
  authenticated,
}: {
  guides: FixGuideRow[];
  initialQuery?: string;
  initialSessions: TroubleshootingSessionRecord[];
  authenticated: boolean;
}) {
  const [tab, setTab] = useState<"ai-guides" | "decision-tree">("ai-guides");

  // Opening a guide from the AI chat brings its tab to the front
  const guide = useSearchParams().get("guide");
  const [seenGuide, setSeenGuide] = useState(guide);
  if (seenGuide !== guide) {
    setSeenGuide(guide);
    if (guide) setTab("ai-guides");
  }

  return (
    <div>
      <div className="pc-tools-nav" role="tablist" aria-label="Fix Hub modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ai-guides"}
          className={`pc-tools-tab${tab === "ai-guides" ? " is-active" : ""}`}
          onClick={() => setTab("ai-guides")}
        >
          <Sparkles size={15} aria-hidden="true" /> AI Chat &amp; 30 Official Guides
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "decision-tree"}
          className={`pc-tools-tab${tab === "decision-tree" ? " is-active" : ""}`}
          onClick={() => setTab("decision-tree")}
        >
          <Stethoscope size={15} aria-hidden="true" /> Guided Decision Tree (Safe Step-by-Step)
        </button>
      </div>

      {tab === "decision-tree" ? (
        <GuidedTroubleshooterPanel
          initialSessions={initialSessions}
          authenticated={authenticated}
        />
      ) : (
        <FixStudio
          guides={guides}
          initialQuery={initialQuery}
        />
      )}
    </div>
  );
}
