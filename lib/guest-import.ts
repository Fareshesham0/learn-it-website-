import "server-only";

import { createHash } from "node:crypto";

/** Most items moved from the browser to an account in one go; the rest follow on the next visit. */
export const MAX_GUEST_ITEMS = 30;

export type GuestImportResult<T> = { ok: boolean; items: T[]; importedLocalIds: string[] };

/** Same guest item and account always give the same id, so importing twice can't make copies. */
export function importedItemId(userId: string, localId: string): string {
  const hex = createHash("sha256").update(`${userId}:${localId}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function pastDate(value: unknown): string {
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return new Date(Number.isFinite(time) ? Math.min(time, Date.now()) : Date.now()).toISOString();
}

export function cleanText(value: unknown, maxLength: number): string | null {
  return (typeof value === "string" && value.trim().slice(0, maxLength)) || null;
}
