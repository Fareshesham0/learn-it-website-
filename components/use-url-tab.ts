"use client";

import { useSearchParams } from "next/navigation";

/**
 * Keeps the open tab in the address (`?tool=prices`), so links to a tab, sharing and the Back button all work.
 * The first option is the default and leaves the address clean.
 */
export function useUrlTab<T extends string>(param: string, options: readonly T[]): [T, (next: T) => void] {
  const asked = useSearchParams().get(param);
  const tab = options.find((option) => option === asked) ?? options[0];
  const openTab = (next: T) => {
    if (next === tab) return;
    const url = new URL(window.location.href);
    if (next === options[0]) url.searchParams.delete(param);
    else url.searchParams.set(param, next);
    window.history.pushState(null, "", url);
  };
  return [tab, openTab];
}
