import type { ImageKind } from "@/lib/image-type";

export type MediaErrorCode = "TOO_LARGE" | "UNSUPPORTED_TYPE" | "NOT_CONFIGURED" | "UPLOAD_FAILED";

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

/** Where images live. Development writes to disk; production uses a CDN adapter (Cloudinary). */
export interface MediaStorage {
  put(bytes: Uint8Array, kind: ImageKind): Promise<StoredImage>;
}
