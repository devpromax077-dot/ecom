/** Only same-site paths may follow a sign-in, so the login page cannot be used to send people elsewhere. */
export function safeNextPath(value: string | string[] | undefined, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
