import { createHash } from "node:crypto";

/**
 * Pure helpers for signed Cloudinary uploads. No framework imports, so they can be unit tested.
 * The API secret never leaves the server: only the signature is sent.
 */

export type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

export const CLOUDINARY_FOLDER = "lumera-skin";

/** Returns the configuration only when all three values are present; otherwise null. */
export function readCloudinaryConfig(
  source: Record<string, string | undefined>,
): CloudinaryConfig | null {
  const cloudName = source.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = source.CLOUDINARY_API_KEY?.trim();
  const apiSecret = source.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/**
 * Cloudinary signature: parameters sorted by name, joined as key=value with &, the API secret
 * appended, then SHA-1 in hex.
 */
export function signUploadParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${payload}${apiSecret}`).digest("hex");
}

export function cloudinaryUploadUrl(cloudName: string): string {
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
}
