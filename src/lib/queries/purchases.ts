import "server-only";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export interface PurchaseRow {
  id: string;
  reference: string | null;
  date: string;
  supplierName: string | null;
  itemCount: number;
  totalQuantity: number;
  totalCost: number;
  notes: string | null;
  items: {
    productName: string;
    sku: string;
    quantity: number;
    unitCost: number;
    lineTotal: number;
  }[];
}

export async function getPurchases(): Promise<PurchaseRow[]> {
  const purchases = await prisma.purchase.findMany({
    orderBy: { purchaseDate: "desc" },
    include: {
      supplier: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });

  return purchases.map((p) => {
    const items = p.items.map((it) => {
      const unitCost = toNumber(it.unitCost);
      return {
        productName: it.product.name,
        sku: it.product.sku,
        quantity: it.quantity,
        unitCost,
        lineTotal: unitCost * it.quantity,
      };
    });
    return {
      id: p.id,
      reference: p.reference,
      date: p.purchaseDate.toISOString(),
      supplierName: p.supplier?.name ?? null,
      itemCount: items.length,
      totalQuantity: items.reduce((s, i) => s + i.quantity, 0),
      totalCost: items.reduce((s, i) => s + i.lineTotal, 0),
      notes: p.notes,
      items,
    };
  });
}
