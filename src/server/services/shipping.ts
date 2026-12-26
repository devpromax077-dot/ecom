import "server-only";
import type { ClientSession } from "mongoose";
import { DEFAULT_SHIPPING, resolveShippingRule, type ShippingRule } from "@/lib/pricing";
import { ShippingSettings } from "@/server/models";

/** Shipping rule for a delivery city: the stored settings, with any city-specific rate applied. */
export async function loadShippingRule(
  city: string,
  session?: ClientSession,
): Promise<ShippingRule> {
  const query = ShippingSettings.findOne({ key: "default" });
  const settings = await (session ? query.session(session) : query).lean();
  if (!settings) return resolveShippingRule(DEFAULT_SHIPPING, [], city);
  const overrides = (settings.cityOverrides ?? []).flatMap(
    (override: { city: string; flatRate?: number | null }) =>
      typeof override.flatRate === "number"
        ? [{ city: override.city, flatRate: override.flatRate }]
        : [],
  );
  return resolveShippingRule(
    { flatRate: settings.flatRate, freeThreshold: settings.freeThreshold ?? null },
    overrides,
    city,
  );
}
