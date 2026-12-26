import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  cloudinaryUploadUrl,
  readCloudinaryConfig,
  signUploadParams,
} from "@/lib/cloudinary-rules";

describe("readCloudinaryConfig", () => {
  it("returns null unless all three values are set", () => {
    expect(readCloudinaryConfig({})).toBeNull();
    expect(
      readCloudinaryConfig({ CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "1" }),
    ).toBeNull();
  });

  it("trims values and returns the configuration", () => {
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: " demo ",
        CLOUDINARY_API_KEY: "123",
        CLOUDINARY_API_SECRET: "shh",
      }),
    ).toEqual({ cloudName: "demo", apiKey: "123", apiSecret: "shh" });
  });

  it("treats a blank secret as not configured", () => {
    expect(
      readCloudinaryConfig({
        CLOUDINARY_CLOUD_NAME: "demo",
        CLOUDINARY_API_KEY: "123",
        CLOUDINARY_API_SECRET: "   ",
      }),
    ).toBeNull();
  });
});

describe("signUploadParams", () => {
  it("sorts parameters by name and appends the secret before hashing", () => {
    const expected = createHash("sha1")
      .update("folder=lumera-skin&timestamp=1700000000my-secret")
      .digest("hex");
    expect(signUploadParams({ timestamp: 1700000000, folder: "lumera-skin" }, "my-secret")).toBe(
      expected,
    );
  });

  it("changes when the secret changes", () => {
    const params = { folder: "lumera-skin", timestamp: 1700000000 };
    expect(signUploadParams(params, "a")).not.toBe(signUploadParams(params, "b"));
  });
});

describe("cloudinaryUploadUrl", () => {
  it("uses the image upload endpoint for the account", () => {
    expect(cloudinaryUploadUrl("demo")).toBe("https://api.cloudinary.com/v1_1/demo/image/upload");
  });
});
