"use client";

import { useEffect } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/site-ui";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page-main page-width">
      <PageHeader
        area="fix"
        eyebrow="Something went wrong"
        title="This page couldn't load"
        description="Try again. If it keeps happening, come back in a few minutes. Your saved progress is safe."
      />
      <div className="message-actions">
        <button type="button" className="button button-primary" onClick={() => retry()}>Try again</button>
        <Link className="button-secondary" href="/">Go to the home page</Link>
      </div>
      {error.digest && <p className="message-code">Error code: {error.digest}</p>}
    </div>
  );
}
