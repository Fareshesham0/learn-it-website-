"use client";

import { useSyncExternalStore } from "react";

const noChanges = () => () => {};

/** A date in the visitor's own time zone. The server only knows UTC, so that shows until the page loads. */
export function LocalTime({ iso, withTime = false }: { iso: string; withTime?: boolean }) {
  const format = (timeZone?: string) =>
    new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      ...(withTime ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }),
      timeZone,
    }).format(new Date(iso));
  const text = useSyncExternalStore(noChanges, () => format(), () => format("UTC"));
  return <time dateTime={iso}>{text}</time>;
}
