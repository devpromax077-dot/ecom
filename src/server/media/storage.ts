import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_IMAGE_TYPES,
  detectImageKind,
  MAX_IMAGE_BYTES,
  type ImageKind,
} from "@/lib/image-type";

export type MediaErrorCode = "TOO_LARGE" | "UNSUPPORTED_TYPE" | "NOT_CONFIGURED";

export class MediaError extends Error {
  constructor(
    readonly code: MediaErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MediaError";
  }
}

export type StoredImage = { url: string };

/** Where images live. The local adapter is for development; production needs a CDN adapter (Cloudinary, M8). */
export interface MediaStorage {
  put(bytes: Uint8Array, kind: ImageKind): Promise<StoredImage>;
}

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

export function getMediaStorage(): MediaStorage {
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
