import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env-schema";

const valid = {
  MONGODB_URI: "mongodb+srv://user:pass@cluster.example.net/storefront",
  NEXT_PUBLIC_SITE_URL: "https://shop.example.com",
};

describe("parseEnv", () => {
  it("accepts a valid configuration and applies defaults", () => {
    const env = parseEnv({ MONGODB_URI: valid.MONGODB_URI });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.NODE_ENV).toBe("development");
  });

  it("keeps explicit values", () => {
    expect(parseEnv(valid).NEXT_PUBLIC_SITE_URL).toBe("https://shop.example.com");
  });

  it("rejects a missing MongoDB URI", () => {
    expect(() => parseEnv({})).toThrow(/MONGODB_URI/);
  });

  it("rejects a non-MongoDB URI scheme", () => {
    expect(() => parseEnv({ MONGODB_URI: "postgres://localhost/db" })).toThrow(
      /must start with mongodb/,
    );
  });

  it("rejects a relative site URL", () => {
    expect(() => parseEnv({ ...valid, NEXT_PUBLIC_SITE_URL: "/shop" })).toThrow(/absolute URL/);
  });
});
