import { getStockTake } from "@/lib/queries/inventory";
import { StockTakeClient } from "@/components/inventory/stock-take-client";

export const dynamic = "force-dynamic";

export default async function StockTakePage() {
  const rows = await getStockTake();
  return <StockTakeClient rows={rows} />;
}
