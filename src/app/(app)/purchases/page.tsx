import { getPurchases } from "@/lib/queries/purchases";
import { getProductOptions, getSuppliers } from "@/lib/queries/catalogue";
import { PurchasesClient } from "@/components/purchases/purchases-client";

export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
  const [purchases, products, suppliers] = await Promise.all([
    getPurchases(),
    getProductOptions(),
    getSuppliers(),
  ]);

  return (
    <PurchasesClient
      purchases={purchases}
      products={products}
      suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
    />
  );
}
