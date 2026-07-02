export type StockLevel = "out" | "low" | "ok";

export function stockLevel(quantity: number, minLevel: number): StockLevel {
  if (quantity <= 0) return "out";
  if (quantity <= minLevel) return "low";
  return "ok";
}

export const STOCK_LABEL: Record<StockLevel, string> = {
  out: "Out of stock",
  low: "Low stock",
  ok: "In stock",
};
