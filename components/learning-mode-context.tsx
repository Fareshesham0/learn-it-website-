"use client";

import { createContext, useCallback, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { updateLearningModeAction } from "@/app/actions/profile";
import type { LearningMode } from "@/lib/supabase/database.types";

const STORAGE_KEY = "learn-it-learning-mode";
const VALID_MODES: LearningMode[] = ["Explorer", "Learner", "Technical"];

type LearningModeContextValue = {
  mode: LearningMode;
  setMode: (next: LearningMode) => void;
  saving: boolean;
  authenticated: boolean;
};

const LearningModeContext = createContext<LearningModeContextValue>({
  mode: "Learner",
  setMode: () => {},
  saving: false,
  authenticated: false,
});

function isValidMode(val: unknown): val is LearningMode {
  return typeof val === "string" && VALID_MODES.includes(val as LearningMode);
}

export function LearningModeProvider({
  initialMode = "Learner",
  authenticated = false,
  children,
}: {
  initialMode?: LearningMode;
  authenticated?: boolean;
  children: ReactNode;
}) {
  const [mode, setModeState] = useState<LearningMode>(initialMode);
  const [saving, startTransition] = useTransition();

  // Follow the account after signing in, or after the mode is changed on the profile page
  const [account, setAccount] = useState({ initialMode, authenticated });
  if (account.initialMode !== initialMode || account.authenticated !== authenticated) {
    setAccount({ initialMode, authenticated });
    if (authenticated) setModeState(initialMode);
  }

  useEffect(() => {
    if (authenticated) return;
    queueMicrotask(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (isValidMode(saved)) {
          setModeState(saved);
        }
      } catch {
        // Ignore storage access errors in restricted browsers.
      }
    });
  }, [authenticated]);

  const setMode = useCallback(
    (next: LearningMode) => {
      setModeState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors.
      }
      if (authenticated) {
        startTransition(async () => {
          const formData = new FormData();
          formData.set("learning_mode", next);
          // Offline, the choice still holds in this browser
          await updateLearningModeAction(null, formData).catch(() => null);
        });
      }
    },
    [authenticated],
  );

  return (
    <LearningModeContext.Provider value={{ mode, setMode, saving, authenticated }}>
      {children}
    </LearningModeContext.Provider>
  );
}

export function useLearningMode() {
  return useContext(LearningModeContext);
}
