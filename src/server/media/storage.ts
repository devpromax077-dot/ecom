import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ALLOWED_IMAGE_TYPES, detectImageKind, MAX_IMAGE_BYTES } from "@/lib/image-type";
import { readCloudinaryConfig } from "@/lib/cloudinary-rules";
import { cloudinaryStorage } from "./cloudinary";
import { MediaError, type MediaStorage, type StoredImage } from "./errors";

export { MediaError, type MediaErrorCode, type MediaStorage, type StoredImage } from "./errors";

const localStorage: MediaStorage = {
  async put(bytes, kind) {
    const year = String(new Date().getUTCFullYear());
    const folder = path.join(process.cwd(), "public", "uploads", year);
    await mkdir(folder, { recursive: true });
    const name = `${randomUUID()}.${ALLOWED_IMAGE_TYPES[kind].extension}`;
    await writeFile(path.join(folder, name), bytes, { flag: "wx" });
    return { url: `/uploads/${year}/${name}` };
  },
};

/**
 * Cloudinary when its three variables are set. Otherwise local disk in development, and an error in
 * production, so a deployed site never writes uploads into its own build folder.
 */
export function getMediaStorage(): MediaStorage {
  const cloudinary = readCloudinaryConfig(process.env);
  if (cloudinary) return cloudinaryStorage(cloudinary);
  if (process.env.NODE_ENV === "production") {
    throw new MediaError("NOT_CONFIGURED", "Image storage is not configured for production yet.");
  }
  return localStorage;
}

/** Validates size and content, then stores the image. The file name and MIME type from the browser are ignored. */
export async function storeImage(bytes: Uint8Array): Promise<StoredImage> {
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new MediaError("TOO_LARGE", "Images must be 5 MB or smaller.");
  }
  const kind = detectImageKind(bytes);
  if (!kind) {
    throw new MediaError("UNSUPPORTED_TYPE", "Upload a JPEG, PNG or WebP image.");
  }
  return getMediaStorage().put(bytes, kind);
}
