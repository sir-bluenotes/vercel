import "server-only";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export interface InventoryRow {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  status: string;
  quantityInStock: number;
  minStockLevel: number;
  supplierCost: number;
  sellingPrice: number;
  stockValue: number; // remaining units valued at their FIFO layer cost
  potentialRevenue: number; // remaining units at selling price
}

async function stockValueByProduct(): Promise<Map<string, number>> {
  const layers = await prisma.costLayer.findMany({
    where: { remaining: { gt: 0 } },
    select: { productId: true, remaining: true, unitCost: true },
  });
  const map = new Map<string, number>();
  for (const l of layers) {
    map.set(l.productId, (map.get(l.productId) ?? 0) + l.remaining * toNumber(l.unitCost));
  }
  return map;
}

export async function getInventory(): Promise<InventoryRow[]> {
  const [products, valueMap] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      include: { category: { select: { name: true } } },
    }),
    stockValueByProduct(),
  ]);

  return products.map((p) => {
    const sellingPrice = toNumber(p.sellingPrice);
    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      status: p.status,
      quantityInStock: p.quantityInStock,
      minStockLevel: p.minStockLevel,
      supplierCost: toNumber(p.currentCost),
      sellingPrice,
      stockValue: Math.round((valueMap.get(p.id) ?? 0) * 100) / 100,
      potentialRevenue: sellingPrice * p.quantityInStock,
    };
  });
}

export interface StockTakeRow {
  id: string;
  name: string;
  sku: string;
  categoryName: string;
  purchased: number;
  sold: number;
  expected: number; // system quantity on hand
  minStockLevel: number;
}

export async function getStockTake(): Promise<StockTakeRow[]> {
  const [products, movements] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      include: { category: { select: { name: true } } },
    }),
    prisma.inventoryMovement.groupBy({
      by: ["productId", "type"],
      _sum: { quantity: true },
    }),
  ]);

  // Build purchased (stock in) and sold (stock out) totals per product.
  const purchased = new Map<string, number>();
  const sold = new Map<string, number>();
  for (const m of movements) {
    const qty = m._sum.quantity ?? 0;
    if (m.type === "PURCHASE" || m.type === "RETURN") {
      purchased.set(m.productId, (purchased.get(m.productId) ?? 0) + qty);
    } else if (m.type === "SALE" || m.type === "TRANSFER") {
      sold.set(m.productId, (sold.get(m.productId) ?? 0) + Math.abs(qty));
    } else if (m.type === "ADJUSTMENT") {
      // Adjustments net into the "purchased" side (can be +/-).
      purchased.set(m.productId, (purchased.get(m.productId) ?? 0) + qty);
    }
  }

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    categoryName: p.category.name,
    purchased: purchased.get(p.id) ?? 0,
    sold: sold.get(p.id) ?? 0,
    expected: p.quantityInStock,
    minStockLevel: p.minStockLevel,
  }));
}
