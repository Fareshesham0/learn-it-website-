/** Where to go after signing in. Only pages on this site, so a crafted link can't send people elsewhere. */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])[^\\\s]*$/.test(value) || value.length > 300) return "/profile";
  return /^\/(login|signup|forgot-password|reset-password|auth)\b/.test(value) ? "/profile" : value;
}
