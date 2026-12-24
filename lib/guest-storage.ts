/** Things saved in the browser by visitors who aren't signed in. */
export function readGuestItems<T>(key: string): T[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => item !== null && typeof item === "object") : [];
  } catch {
    return [];
  }
}

export function writeGuestItems<T>(key: string, items: T[]) {
  try {
    if (items.length > 0) window.localStorage.setItem(key, JSON.stringify(items));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage is full or blocked; the items still work until the page closes.
  }
}
