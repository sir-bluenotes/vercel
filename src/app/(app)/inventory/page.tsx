import { getInventory } from "@/lib/queries/inventory";
import { InventoryClient } from "@/components/inventory/inventory-client";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const rows = await getInventory();
  return <InventoryClient rows={rows} />;
}
