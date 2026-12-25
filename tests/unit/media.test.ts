import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "@/lib/image-type";
import { MediaError, storeImage } from "@/server/media/storage";

// These checks run before anything touches the disk, so no files are written.
describe("storeImage validation", () => {
  it("refuses files that are not images, whatever their name says", async () => {
    const script = new TextEncoder().encode("<script>alert(1)</script>");
    const error = await storeImage(script).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MediaError);
    expect((error as MediaError).code).toBe("UNSUPPORTED_TYPE");
  });

  it("refuses images over the size limit", async () => {
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set([0xff, 0xd8, 0xff], 0);
    const error = await storeImage(big).catch((e: unknown) => e);
    expect((error as MediaError).code).toBe("TOO_LARGE");
  });
});
