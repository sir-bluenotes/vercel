import { getSales } from "@/lib/queries/sales";
import { getProductOptions } from "@/lib/queries/catalogue";
import { SalesClient } from "@/components/sales/sales-client";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const [sales, products] = await Promise.all([getSales(), getProductOptions()]);
  return <SalesClient sales={sales} products={products} />;
}
