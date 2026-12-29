import { z } from "zod";

/** Delivery details kept in this browser only, and only when the buyer ticks the box. */
const STORAGE_KEY = "lumera-checkout";

const savedDetailsSchema = z.object({
  email: z.string().max(160),
  firstName: z.string().max(60),
  lastName: z.string().max(60),
  phone: z.string().max(20),
  line1: z.string().max(240),
  city: z.string().max(80),
  postalCode: z.string().max(5),
});

export type SavedDetails = z.infer<typeof savedDetailsSchema>;

export function readSavedDetails(): SavedDetails | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = savedDetailsSchema.safeParse(raw ? JSON.parse(raw) : null);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Pass null to forget the details, which is what unticking the box does. */
export function writeSavedDetails(details: SavedDetails | null): void {
  try {
    if (details) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be full or blocked; the order itself is not affected.
  }
}
