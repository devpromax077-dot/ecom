import "server-only";
import { ALLOWED_IMAGE_TYPES, type ImageKind } from "@/lib/image-type";
import {
  CLOUDINARY_FOLDER,
  cloudinaryUploadUrl,
  signUploadParams,
  type CloudinaryConfig,
} from "@/lib/cloudinary-rules";
import { MediaError, type MediaStorage } from "./errors";

const UPLOAD_TIMEOUT_MS = 15_000;

/** Stores images on Cloudinary through a signed server-side upload. Returns the secure https URL. */
export function cloudinaryStorage(config: CloudinaryConfig): MediaStorage {
  return {
    async put(bytes, kind: ImageKind) {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signUploadParams(
        { folder: CLOUDINARY_FOLDER, timestamp },
        config.apiSecret,
      );
      const form = new FormData();
      form.append(
        "file",
        new Blob([new Uint8Array(bytes)], { type: ALLOWED_IMAGE_TYPES[kind].mime }),
        `upload.${ALLOWED_IMAGE_TYPES[kind].extension}`,
      );
      form.append("api_key", config.apiKey);
      form.append("folder", CLOUDINARY_FOLDER);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);

      let response: Response;
      try {
        response = await fetch(cloudinaryUploadUrl(config.cloudName), {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
        });
      } catch {
        throw new MediaError("UPLOAD_FAILED", "The image could not be uploaded. Please try again.");
      }
      if (!response.ok) {
        throw new MediaError("UPLOAD_FAILED", "The image could not be uploaded. Please try again.");
      }
      const body = (await response.json()) as { secure_url?: unknown };
      if (typeof body.secure_url !== "string" || !body.secure_url.startsWith("https://")) {
        throw new MediaError("UPLOAD_FAILED", "The image could not be uploaded. Please try again.");
      }
      return { url: body.secure_url };
    },
  };
}
