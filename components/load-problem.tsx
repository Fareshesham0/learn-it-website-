"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Shown in place of content the database didn't return. `what` starts the sentence: "The lessons". */
export function LoadProblem({ what }: { what: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="empty-state load-problem" role="status">
      <div>
        <strong>{what} couldn&apos;t load</strong>
        <p>Something is wrong on our side, not with your device. Please try again in a minute.</p>
        <button type="button" className="button-secondary" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
          {pending ? "Trying..." : "Try again"}
        </button>
      </div>
    </div>
  );
}
