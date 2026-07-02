// Central currency + number formatting. Default currency is Kenyan Shilling
// to match the domain examples (KES 250 per bucket); change CURRENCY here.
export const CURRENCY = "KES";

const nf = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const nfCompact = new Intl.NumberFormat("en-KE", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Format a money value. Accepts number | string | Prisma.Decimal. */
export function formatMoney(value: number | string | { toString(): string } | null | undefined): string {
  const n = toNumber(value);
  return nf.format(n);
}

/** Compact money for tight card labels, e.g. KES 1.2M. */
export function formatMoneyCompact(value: number | string | { toString(): string } | null | undefined): string {
  return `${CURRENCY} ${nfCompact.format(toNumber(value))}`;
}

export function formatNumber(value: number | string | null | undefined): string {
  return new Intl.NumberFormat("en-KE").format(toNumber(value));
}

/** Safely coerce Prisma.Decimal / string / number to a JS number. */
export function toNumber(value: number | string | { toString(): string } | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  const n = Number(value.toString());
  return Number.isFinite(n) ? n : 0;
}
