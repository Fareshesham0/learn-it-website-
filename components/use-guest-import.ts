"use client";

import { useEffect, useRef } from "react";
import { readGuestItems, writeGuestItems } from "@/lib/guest-storage";

/**
 * After someone signs in, moves what they saved as a guest into their account. Items leave the
 * browser only once the account has them, so a failed attempt is retried on the next visit.
 */
export function useGuestImport<T extends { id?: string }>({
  storageKey,
  authenticated,
  importItems,
  onImported,
}: {
  storageKey: string;
  authenticated: boolean;
  importItems: (items: T[]) => Promise<{ ok: boolean; items: T[]; importedLocalIds: string[] }>;
  onImported: (accountItems: T[], movedCount: number) => void;
}) {
  const latest = useRef({ importItems, onImported });
  useEffect(() => {
    latest.current = { importItems, onImported };
  });

  const importing = useRef(false);
  useEffect(() => {
    if (!authenticated || importing.current) return;
    const guestItems = readGuestItems<T>(storageKey);
    if (guestItems.length === 0) return;
    importing.current = true;
    latest.current
      .importItems(guestItems)
      .then((res) => {
        if (!res.ok) return;
        const moved = new Set(res.importedLocalIds);
        writeGuestItems(storageKey, readGuestItems<T>(storageKey).filter((item) => !item.id || !moved.has(item.id)));
        latest.current.onImported(res.items, moved.size);
      })
      .catch(() => {
        // Still in this browser, so the next visit tries again.
      })
      .finally(() => {
        importing.current = false;
      });
  }, [authenticated, storageKey]);
}
