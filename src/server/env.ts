import "server-only";
import { parseEnv, type Env } from "@/lib/env-schema";

let cached: Env | undefined;

/** Validated server environment. Throws on first access if configuration is invalid. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
