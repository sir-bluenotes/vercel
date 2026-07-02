import "server-only";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";
import { PAYMENT_METHOD_LABELS } from "@/lib/validation";

export const REPORT_TYPES = ["purchases", "sales", "inventory", "profit"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export function isReportType(v: string): v is ReportType {
  return (REPORT_TYPES as readonly string[]).includes(v);
}

interface Report {
  filename: string;
  rows: Record<string, string | number>[];
}

const d = (date: Date) => format(date, "yyyy-MM-dd");

async function purchasesReport(): Promise<Report> {
  const purchases = await prisma.purchase.findMany({
    orderBy: { purchaseDate: "desc" },
    include: {
      supplier: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });
  const rows = purchases.flatMap((p) =>
    p.items.map((it) => ({
      Date: d(p.purchaseDate),
      Reference: p.reference ?? "",
      Supplier: p.supplier?.name ?? "",
      Product: it.product.name,
      SKU: it.product.sku,
      Quantity: it.quantity,
      "Unit Cost": toNumber(it.unitCost),
      "Line Total": toNumber(it.unitCost) * it.quantity,
    }))
  );
  return { filename: "purchase-report", rows };
}

async function salesReport(): Promise<Report> {
  const sales = await prisma.sale.findMany({
    orderBy: { saleDate: "desc" },
    include: { items: { include: { product: { select: { name: true, sku: true } } } } },
  });
  const rows = sales.flatMap((s) =>
    s.items.map((it) => {
      const revenue = toNumber(it.sellingPrice) * it.quantity;
      const cogs = toNumber(it.cogs);
      return {
        Date: d(s.saleDate),
        Reference: s.reference ?? "",
        Customer: s.customerName ?? "Walk-in",
        Payment: PAYMENT_METHOD_LABELS[s.paymentMethod] ?? s.paymentMethod,
        Product: it.product.name,
        SKU: it.product.sku,
        Quantity: it.quantity,
        "Unit Price": toNumber(it.sellingPrice),
        Revenue: revenue,
        COGS: cogs,
        Profit: Math.round((revenue - cogs) * 100) / 100,
      };
    })
  );
  return { filename: "sales-report", rows };
}

async function inventoryReport(): Promise<Report> {
  const [products, layers] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      include: { category: { select: { name: true } }, supplier: { select: { name: true } } },
    }),
    prisma.costLayer.findMany({
      where: { remaining: { gt: 0 } },
      select: { productId: true, remaining: true, unitCost: true },
    }),
  ]);
  const valueMap = new Map<string, number>();
  for (const l of layers) {
    valueMap.set(l.productId, (valueMap.get(l.productId) ?? 0) + l.remaining * toNumber(l.unitCost));
  }
  const rows = products.map((p) => ({
    Product: p.name,
    SKU: p.sku,
    Category: p.category.name,
    Supplier: p.supplier?.name ?? "",
    "Qty In Stock": p.quantityInStock,
    "Min Level": p.minStockLevel,
    "Supplier Cost": toNumber(p.currentCost),
    "Selling Price": toNumber(p.sellingPrice),
    "Stock Value": Math.round((valueMap.get(p.id) ?? 0) * 100) / 100,
    "Potential Revenue": toNumber(p.sellingPrice) * p.quantityInStock,
    Status: p.status,
  }));
  return { filename: "inventory-report", rows };
}

async function profitReport(): Promise<Report> {
  const saleItems = await prisma.saleItem.findMany({
    include: { product: { select: { name: true, sku: true, category: { select: { name: true } } } } },
  });
  const map = new Map<string, { name: string; sku: string; category: string; qty: number; revenue: number; cogs: number }>();
  for (const it of saleItems) {
    const key = it.product.sku;
    const rec =
      map.get(key) ??
      { name: it.product.name, sku: it.product.sku, category: it.product.category.name, qty: 0, revenue: 0, cogs: 0 };
    rec.qty += it.quantity;
    rec.revenue += toNumber(it.sellingPrice) * it.quantity;
    rec.cogs += toNumber(it.cogs);
    map.set(key, rec);
  }
  const rows = [...map.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .map((r) => {
      const profit = r.revenue - r.cogs;
      return {
        Product: r.name,
        SKU: r.sku,
        Category: r.category,
        "Units Sold": r.qty,
        Revenue: Math.round(r.revenue * 100) / 100,
        COGS: Math.round(r.cogs * 100) / 100,
        "Gross Profit": Math.round(profit * 100) / 100,
        "Margin %": r.revenue > 0 ? Math.round((profit / r.revenue) * 1000) / 10 : 0,
      };
    });
  return { filename: "profit-report", rows };
}

export async function buildReport(type: ReportType): Promise<Report> {
  switch (type) {
    case "purchases": return purchasesReport();
    case "sales": return salesReport();
    case "inventory": return inventoryReport();
    case "profit": return profitReport();
  }
}
