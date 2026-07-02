import { Badge } from "@/components/ui/badge";
import { stockLevel, STOCK_LABEL } from "@/lib/stock";

export function ProductStatusBadge({ status }: { status: string }) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>;
  if (status === "INACTIVE") return <Badge variant="secondary">Inactive</Badge>;
  return <Badge variant="outline">Discontinued</Badge>;
}

export function StockBadge({ quantity, minLevel }: { quantity: number; minLevel: number }) {
  const level = stockLevel(quantity, minLevel);
  const variant = level === "out" ? "destructive" : level === "low" ? "warning" : "success";
  return <Badge variant={variant}>{STOCK_LABEL[level]}</Badge>;
}
