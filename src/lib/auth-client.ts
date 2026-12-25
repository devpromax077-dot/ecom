import { createAuthClient } from "better-auth/react";

/** Browser auth client. Only the public site URL is read here; secrets stay on the server. */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_SITE_URL,
});
