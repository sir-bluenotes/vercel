import "server-only";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export interface SaleRow {
  id: string;
  reference: string | null;
  date: string;
  customerName: string | null;
  paymentMethod: string;
  notes: string | null;
  itemCount: number;
  totalQuantity: number;
  revenue: number;
  cogs: number;
  profit: number;
  items: {
    productName: string;
    sku: string;
    quantity: number;
    sellingPrice: number;
    cogs: number;
    lineRevenue: number;
    lineProfit: number;
  }[];
}

export async function getSales(): Promise<SaleRow[]> {
  const sales = await prisma.sale.findMany({
    orderBy: { saleDate: "desc" },
    include: {
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });

  return sales.map((s) => {
    const items = s.items.map((it) => {
      const sellingPrice = toNumber(it.sellingPrice);
      const cogs = toNumber(it.cogs);
      const lineRevenue = sellingPrice * it.quantity;
      return {
        productName: it.product.name,
        sku: it.product.sku,
        quantity: it.quantity,
        sellingPrice,
        cogs,
        lineRevenue,
        lineProfit: lineRevenue - cogs,
      };
    });
    const revenue = items.reduce((sum, i) => sum + i.lineRevenue, 0);
    const cogs = items.reduce((sum, i) => sum + i.cogs, 0);
    return {
      id: s.id,
      reference: s.reference,
      date: s.saleDate.toISOString(),
      customerName: s.customerName,
      paymentMethod: s.paymentMethod,
      notes: s.notes,
      itemCount: items.length,
      totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
      revenue,
      cogs,
      profit: revenue - cogs,
      items,
    };
  });
}
