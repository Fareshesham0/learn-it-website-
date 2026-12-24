"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Award, CheckCircle2, Sparkles } from "lucide-react";
import { completeLessonAction, startLessonAction } from "@/app/actions/learning";
import { SignInLink } from "@/components/sign-in-link";
import { Button, StatusBadge } from "@/components/site-ui";
import { keepPageOnFailure } from "@/lib/keep-page";

const startLesson = keepPageOnFailure(startLessonAction);
const completeLesson = keepPageOnFailure(completeLessonAction);

export function LessonProgressControls({
  pathSlug,
  lessonSlug,
  status,
  authenticated,
  nextLessonHref,
  isFinalMission = false,
  isLastInPath = false,
}: {
  pathSlug: string;
  lessonSlug: string;
  status: string | null;
  authenticated: boolean;
  nextLessonHref?: string;
  isFinalMission?: boolean;
  isLastInPath?: boolean;
}) {
  const [startState, startAction, starting] = useActionState(startLesson, null);
  const [completeState, completeAction, completing] = useActionState(completeLesson, null);
  const currentStatus = completeState?.status === "success"
    ? "completed"
    : startState?.status === "success"
      ? "in_progress"
      : status ?? "not_started";
  const continueHref = completeState?.continueHref ?? (currentStatus === "completed" ? nextLessonHref : undefined);

  const lessonXp = isFinalMission ? 50 : 20;
  const rewardLabel = isLastInPath
    ? `+${lessonXp} XP, plus 100 XP when every lesson is done`
    : isFinalMission
      ? "+50 XP Final Mission Reward"
      : "+20 XP on completion";

  if (!authenticated) {
    return (
      <section className="lesson-signin-note" aria-label="Lesson completion reward">
        <div>
          <span className="pct-badge is-ok" style={{ marginBottom: 6 }}>
            <Sparkles size={13} aria-hidden="true" /> {rewardLabel}
          </span>
          <p style={{ margin: 0 }}>Sign in to claim XP, unlock badges, and save your progress across devices.</p>
        </div>
        <SignInLink className="button-primary">Sign in to claim XP</SignInLink>
      </section>
    );
  }

  return (
    <section className="lesson-progress-controls" aria-label="Lesson progress">
      <div className="lesson-xp-preview-row">
        <span className="pct-badge is-ok">
          <Award size={14} aria-hidden="true" /> {rewardLabel}
        </span>
        {currentStatus === "in_progress" && <StatusBadge tone="info">In progress</StatusBadge>}
      </div>

      {currentStatus === "completed" ? (
        <div className="lesson-completed-state" role="status">
          <StatusBadge tone="success"><CheckCircle2 size={13} aria-hidden="true" /> Lesson completed</StatusBadge>
          <span>XP recorded on your profile — review anytime!</span>
        </div>
      ) : (
        <div className="lesson-progress-buttons">
          <form action={completeAction}>
            <input type="hidden" name="path_slug" value={pathSlug} />
            <input type="hidden" name="lesson_slug" value={lessonSlug} />
            <Button disabled={starting || completing} type="submit">
              {completing ? "Saving..." : `Mark lesson complete (+${lessonXp} XP)`}
            </Button>
          </form>
          {currentStatus === "not_started" && (
            <form action={startAction}>
              <input type="hidden" name="path_slug" value={pathSlug} />
              <input type="hidden" name="lesson_slug" value={lessonSlug} />
              <Button disabled={starting || completing} type="submit" variant="secondary">
                {starting ? "Saving..." : "Save as in progress"}
              </Button>
            </form>
          )}
        </div>
      )}

      {startState && <p className={`auth-message auth-message-${startState.status}`} role={startState.status === "error" ? "alert" : "status"}>{startState.message}</p>}
      {completeState && <p className={`auth-message auth-message-${completeState.status}`} role={completeState.status === "error" ? "alert" : "status"}>{completeState.message}</p>}
      {completeState?.status === "success" && completeState.xpMessages && completeState.xpMessages.length > 0 && (
        <div className="lesson-xp-feedback" role="status" aria-label="XP earned">
          {completeState.xpMessages.map((message) => <p key={message}>{message}</p>)}
        </div>
      )}
      {completeState?.status === "success" && completeState.badgeMessages && completeState.badgeMessages.length > 0 && (
        <div className="lesson-badge-feedback" role="status" aria-label="Badge unlocked">
          {completeState.badgeMessages.map((message) => <p key={message}>{message}</p>)}
        </div>
      )}
      {continueHref && (
        <Link className="button-primary lesson-continue-next" href={continueHref}>
          Continue to next lesson <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
      {completeState?.status === "success" && completeState.pathComplete && (
        <p className="lesson-path-complete" role="status">You’ve completed this learning path! +100 bonus XP awarded.</p>
      )}
    </section>
  );
}
