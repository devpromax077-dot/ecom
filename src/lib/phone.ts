/**
 * Pakistani mobile numbers. Accepts 03XXXXXXXXX, +923XXXXXXXXX and 00923XXXXXXXXX
 * (spaces, dashes and brackets allowed). Returns E.164 (+92XXXXXXXXXX) or null.
 */
export function normalizePkPhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, "");
  if (/^03\d{9}$/.test(digits)) return `+92${digits.slice(1)}`;
  if (/^\+923\d{9}$/.test(digits)) return digits;
  if (/^00923\d{9}$/.test(digits)) return `+${digits.slice(2)}`;
  return null;
}
