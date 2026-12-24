import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site-ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page-main page-width">
      <PageHeader
        area="explore"
        eyebrow="Page not found"
        title="This page isn't here"
        description="The link may be old, or the address may have a typo."
      />
      <div className="message-actions">
        <Link className="button-primary" href="/learn">Browse lessons</Link>
        <Link className="button-secondary" href="/explore">Explore hardware</Link>
        <Link className="button-secondary" href="/">Go to the home page</Link>
      </div>
    </div>
  );
}
