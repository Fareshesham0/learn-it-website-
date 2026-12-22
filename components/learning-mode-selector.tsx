"use client";

import { useLearningMode } from "@/components/learning-mode-context";
import type { LearningMode } from "@/lib/supabase/database.types";

const modes: { name: LearningMode; description: string }[] = [
  { name: "Explorer", description: "Visual diagrams & interactive mini-games" },
  { name: "Learner", description: "Balanced detail, OS steps & quick quizzes" },
  { name: "Technical", description: "Deep specs, architecture & CLI commands" },
];

export function LearningModeSelector({ saveMode = false }: { saveMode?: boolean }) {
  const { mode, setMode, saving, authenticated } = useLearningMode();
  const showSavedHint = saveMode || authenticated;

  return (
    <fieldset className="learning-mode">
      <legend>Choose your learning depth</legend>
      <div className="mode-options" role="group" aria-label="Learning depth">
        {modes.map((item) => (
          <button
            aria-pressed={mode === item.name}
            className={`mode-option${mode === item.name ? " is-selected" : ""}`}
            disabled={saving}
            key={item.name}
            onClick={() => setMode(item.name)}
            type="button"
          >
            <span className="mode-name">{item.name}</span>
            <span className="mode-description">{item.description}</span>
          </button>
        ))}
      </div>
      <p className="inline-note" style={{ marginTop: 12 }}>
        Active depth: <strong>{mode}</strong>.{" "}
        {saving
          ? "Saving preference to your account..."
          : showSavedHint
            ? "Synced automatically to your profile across all lessons and Hardware Explorer."
            : "Saved in your browser — switch anytime inside any lesson or Explorer view."}
      </p>
    </fieldset>
  );
}
