import "server-only";
import { prisma } from "@/lib/prisma";

export interface StockNotification {
  id: string;
  name: string;
  sku: string;
  quantityInStock: number;
  minStockLevel: number;
  level: "out" | "low";
}

export async function getNotifications() {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, sku: true, quantityInStock: true, minStockLevel: true },
  });

  const items: StockNotification[] = products
    .filter((p) => p.quantityInStock <= p.minStockLevel)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      quantityInStock: p.quantityInStock,
      minStockLevel: p.minStockLevel,
      level: p.quantityInStock <= 0 ? ("out" as const) : ("low" as const),
    }))
    .sort((a, b) => a.quantityInStock - b.quantityInStock);

  return {
    items,
    total: items.length,
    outCount: items.filter((i) => i.level === "out").length,
    lowCount: items.filter((i) => i.level === "low").length,
  };
}

export type NotificationsData = Awaited<ReturnType<typeof getNotifications>>;
