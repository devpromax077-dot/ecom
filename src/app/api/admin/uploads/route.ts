import { MAX_IMAGE_BYTES } from "@/lib/image-type";
import { AuthorizationError, requireAdmin } from "@/server/auth/guards";
import { MediaError, storeImage } from "@/server/media/storage";

const STATUS_BY_CODE = {
  TOO_LARGE: 413,
  UNSUPPORTED_TYPE: 415,
  NOT_CONFIGURED: 503,
  UPLOAD_FAILED: 502,
} as const;

function fail(status: number, code: string, message: string) {
  return Response.json({ code, message }, { status });
}

/** Admin-only image upload. Returns { url } for the stored image. */
export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return error.code === "UNAUTHENTICATED"
        ? fail(401, error.code, error.message)
        : fail(403, error.code, error.message);
    }
    throw error;
  }

  // Reject oversize bodies before reading them. The allowance covers multipart overhead.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_BYTES + 64 * 1024) {
    return fail(413, "TOO_LARGE", "Images must be 5 MB or smaller.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "BAD_REQUEST", "Send the image as multipart form data.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return fail(400, "MISSING_FILE", "Choose an image to upload.");
  }

  try {
    const stored = await storeImage(new Uint8Array(await file.arrayBuffer()));
    return Response.json(stored, { status: 201 });
  } catch (error) {
    if (error instanceof MediaError) {
      return fail(STATUS_BY_CODE[error.code], error.code, error.message);
    }
    throw error;
  }
}
