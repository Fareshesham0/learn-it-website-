/** Lists the browser refused to store, which now live only in this page. */
const unstored = new Set<string>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isDate = (value: unknown) => typeof value === "string" && !Number.isNaN(Date.parse(value));

/** What the pages rely on. One damaged entry would otherwise break the page on every visit. */
const USABLE: Record<string, (item: Record<string, unknown>) => boolean> = {
  "learn-it-guest-builds": (b) => typeof b.id === "string" && typeof b.name === "string" && isRecord(b.parts) && isDate(b.updated_at),
  "learn-it-ts-sessions": (s) => typeof s.id === "string" && typeof s.flow_slug === "string" && Array.isArray(s.answers) && isDate(s.updated_at),
  "learn-it-existing-pc-profiles": (p) => typeof p.name === "string" && isRecord(p.parts),
};

/** Things saved in the browser by visitors who aren't signed in. */
export function readGuestItems<T>(key: string): T[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    const isUsable = USABLE[key] ?? (() => true);
    return Array.isArray(parsed) ? (parsed.filter((item) => isRecord(item) && isUsable(item)) as T[]) : [];
  } catch {
    return [];
  }
}

export function writeGuestItems<T>(key: string, items: T[]) {
  try {
    if (items.length > 0) window.localStorage.setItem(key, JSON.stringify(items));
    else window.localStorage.removeItem(key);
    unstored.delete(key);
  } catch {
    // Storage is full or blocked; the items still work until the page closes.
    unstored.add(key);
  }
}

/** Changes a saved list, starting from what is stored now so nothing saved in another tab is lost. */
export function updateGuestItems<T>(key: string, shown: T[], change: (items: T[]) => T[]): T[] {
  const next = change(unstored.has(key) ? shown : readGuestItems<T>(key));
  writeGuestItems(key, next);
  return next;
}

/** Calls back when another tab changes a saved list. Returns the clean-up. */
export function onGuestItemsChange<T>(key: string, callback: (items: T[]) => void) {
  const handle = (event: StorageEvent) => {
    // A null key means the whole storage was cleared
    if (event.key !== key && event.key !== null) return;
    if (!unstored.has(key)) callback(readGuestItems<T>(key));
  };
  window.addEventListener("storage", handle);
  return () => window.removeEventListener("storage", handle);
}
