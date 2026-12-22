"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Keyboard, Palette, ShieldCheck, UserRound } from "lucide-react";
import { useLearningMode } from "@/components/learning-mode-context";
import { ThemeToggle } from "@/components/theme-toggle";
import type { LearningMode, ShortcutOs } from "@/lib/supabase/database.types";

const PREFERRED_OS_KEY = "learn-it-preferred-os";

export function SettingsClient({ authenticated }: { authenticated: boolean }) {
  const { mode, setMode, saving } = useLearningMode();
  const [preferredOs, setPreferredOs] = useState<ShortcutOs>("windows");

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(PREFERRED_OS_KEY);
        if (saved === "windows" || saved === "macos" || saved === "linux") setPreferredOs(saved);
      } catch {
        // Ignore.
      }
    });
  }, []);

  const updateOs = (next: ShortcutOs) => {
    setPreferredOs(next);
    try {
      window.localStorage.setItem(PREFERRED_OS_KEY, next);
    } catch {
      // Ignore.
    }
  };

  return (
    <div className="settings-list">
      <div className="setting-row">
        <span className="icon-tile blue"><BookOpen size={21} aria-hidden="true" /></span>
        <div style={{ flex: 1 }}>
          <strong>Learning Depth</strong>
          <p>Explorer (pictures &amp; games), Learner (balanced), or Technical (deep specs &amp; CLI).{saving ? " Saving…" : ""}</p>
        </div>
        <select
          className="filter-select"
          value={mode}
          onChange={(e) => setMode(e.target.value as LearningMode)}
          aria-label="Default learning depth"
        >
          <option value="Explorer">Explorer</option>
          <option value="Learner">Learner</option>
          <option value="Technical">Technical</option>
        </select>
      </div>

      <div className="setting-row">
        <span className="icon-tile peach"><Keyboard size={21} aria-hidden="true" /></span>
        <div style={{ flex: 1 }}>
          <strong>Preferred Operating System</strong>
          <p>Default OS tab when opening the Shortcuts Library and Trainer.</p>
        </div>
        <select
          className="filter-select"
          value={preferredOs}
          onChange={(e) => updateOs(e.target.value as ShortcutOs)}
          aria-label="Preferred operating system"
        >
          <option value="windows">Windows</option>
          <option value="macos">macOS</option>
          <option value="linux">Linux (GNOME)</option>
        </select>
      </div>

      <div className="setting-row">
        <span className="icon-tile lemon"><Palette size={21} aria-hidden="true" /></span>
        <div style={{ flex: 1 }}>
          <strong>Appearance</strong>
          <p>Toggle between calm light mode and dark forest theme.</p>
        </div>
        <ThemeToggle />
      </div>

      <div className="setting-row">
        <span className="icon-tile mint"><UserRound size={21} aria-hidden="true" /></span>
        <div style={{ flex: 1 }}>
          <strong>Account &amp; My Builds</strong>
          <p>{authenticated ? "Manage your display name, progress, badges, and saved PC builds." : "Sign in to sync learning progress, XP, badges, and saved builds across devices."}</p>
        </div>
        <Link className="button-secondary" href={authenticated ? "/profile" : "/login"}>
          {authenticated ? "Open Profile" : "Sign in"}
        </Link>
      </div>

      <div className="setting-row">
        <span className="icon-tile mint"><ShieldCheck size={21} aria-hidden="true" /></span>
        <div style={{ flex: 1 }}>
          <strong>Privacy &amp; Data</strong>
          <p>Your saved progress, shortcut mastery, and builds are isolated by Supabase Row Level Security — only you can read or modify them.</p>
        </div>
        <span className="status-badge status-success">RLS Active</span>
      </div>
    </div>
  );
}
