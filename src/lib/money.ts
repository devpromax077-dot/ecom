/** All money is stored as whole rupees (integers). */

const pkr = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

export function formatPKR(amount: number): string {
  return pkr.format(amount);
}

export function isWholeRupees(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}
