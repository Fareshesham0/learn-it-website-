"use client";

import { useActionState, useState } from "react";
import { updateProfileAction } from "@/app/actions/auth";
import { Button } from "@/components/site-ui";
import { keepPageOnFailure } from "@/lib/keep-page";
import type { LearningMode } from "@/lib/supabase/database.types";

const saveProfile = keepPageOnFailure(updateProfileAction);

export function ProfileForm({
  displayName,
  learningMode,
}: {
  displayName: string;
  learningMode: LearningMode;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, null);
  // React resets a form after saving, which would show the old choices again
  const [name, setName] = useState(displayName);
  const [mode, setMode] = useState(learningMode);

  return (
    <form action={formAction} className="profile-form">
      <label className="auth-field" htmlFor="profile-display-name">
        <span>Display name</span>
        <input id="profile-display-name" name="display_name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
      </label>
      <label className="auth-field" htmlFor="profile-learning-mode">
        <span>Learning mode</span>
        <select id="profile-learning-mode" name="learning_mode" value={mode} onChange={(e) => setMode(e.target.value as LearningMode)}>
          <option value="Explorer">Explorer · Visual and simple</option>
          <option value="Learner">Learner · Balanced detail</option>
          <option value="Technical">Technical · Deeper explanations</option>
        </select>
      </label>
      {state && <p className={`auth-message auth-message-${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
      <Button disabled={pending} type="submit">{pending ? "Saving..." : "Save profile"}</Button>
    </form>
  );
}