import { describe, expect, it } from "vitest";
import { isAdmin } from "@/lib/auth-rules";
import { formatPKR, isWholeRupees } from "@/lib/money";
import { normalizePkPhone } from "@/lib/phone";

describe("normalizePkPhone", () => {
  it("normalises local, international and 00-prefixed mobile numbers", () => {
    expect(normalizePkPhone("03001234567")).toBe("+923001234567");
    expect(normalizePkPhone("0300 123 4567")).toBe("+923001234567");
    expect(normalizePkPhone("+923001234567")).toBe("+923001234567");
    expect(normalizePkPhone("00923001234567")).toBe("+923001234567");
  });

  it("rejects landlines, short numbers and other countries", () => {
    expect(normalizePkPhone("0212345678")).toBeNull();
    expect(normalizePkPhone("0300123456")).toBeNull();
    expect(normalizePkPhone("+447700900123")).toBeNull();
    expect(normalizePkPhone("")).toBeNull();
  });
});

describe("money", () => {
  it("formats rupees without decimals", () => {
    expect(formatPKR(1500)).toMatch(/1,500/);
    expect(formatPKR(1500)).toMatch(/PKR|Rs/);
  });

  it("accepts only non-negative whole rupees", () => {
    expect(isWholeRupees(0)).toBe(true);
    expect(isWholeRupees(12.5)).toBe(false);
    expect(isWholeRupees(-1)).toBe(false);
  });
});

describe("isAdmin", () => {
  it("grants access only to the admin role", () => {
    expect(isAdmin({ role: "admin" })).toBe(true);
    expect(isAdmin({ role: "customer" })).toBe(false);
    expect(isAdmin({ role: null })).toBe(false);
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
  });
});
