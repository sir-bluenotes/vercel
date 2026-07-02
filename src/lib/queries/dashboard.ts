import "server-only";
import { startOfDay, subDays, eachDayOfInterval, format, isSameDay } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export async function getDashboardData() {
  const todayStart = startOfDay(new Date());
  const chartStart = startOfDay(subDays(new Date(), 13));

  const [
    totalProducts,
    stockAgg,
    todaysSalesCount,
    todayAgg,
    allTimeAgg,
    costLayers,
    products,
    recentSales,
    chartRecords,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.aggregate({ _sum: { quantityInStock: true } }),
    prisma.sale.count({ where: { saleDate: { gte: todayStart } } }),
    prisma.profitRecord.aggregate({
      _sum: { revenue: true, grossProfit: true },
      where: { date: { gte: todayStart } },
    }),
    prisma.profitRecord.aggregate({ _sum: { revenue: true, grossProfit: true } }),
    prisma.costLayer.findMany({
      where: { remaining: { gt: 0 } },
      select: { remaining: true, unitCost: true },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        sku: true,
        quantityInStock: true,
        minStockLevel: true,
        category: { select: { name: true } },
      },
    }),
    prisma.sale.findMany({
      take: 6,
      orderBy: { saleDate: "desc" },
      include: {
        items: { include: { product: { select: { name: true } } } },
      },
    }),
    prisma.profitRecord.findMany({
      where: { date: { gte: chartStart } },
      select: { date: true, revenue: true, grossProfit: true },
    }),
  ]);

  const inventoryValue = costLayers.reduce(
    (sum, l) => sum + l.remaining * toNumber(l.unitCost),
    0
  );

  const lowStock = products
    .filter((p) => p.quantityInStock <= p.minStockLevel)
    .sort((a, b) => a.quantityInStock - b.quantityInStock);

  // Daily revenue + profit series for the last 14 days.
  const days = eachDayOfInterval({ start: chartStart, end: new Date() });
  const chart = days.map((day) => {
    const dayRecords = chartRecords.filter((r) => isSameDay(r.date, day));
    return {
      label: format(day, "MMM d"),
      revenue: dayRecords.reduce((s, r) => s + toNumber(r.revenue), 0),
      profit: dayRecords.reduce((s, r) => s + toNumber(r.grossProfit), 0),
    };
  });

  return {
    totalProducts,
    currentStock: stockAgg._sum.quantityInStock ?? 0,
    inventoryValue,
    todaysSalesCount,
    todaysRevenue: toNumber(todayAgg._sum.revenue),
    todaysProfit: toNumber(todayAgg._sum.grossProfit),
    totalRevenue: toNumber(allTimeAgg._sum.revenue),
    totalProfit: toNumber(allTimeAgg._sum.grossProfit),
    lowStockCount: lowStock.length,
    lowStock: lowStock.slice(0, 6),
    recentSales: recentSales.map((s) => ({
      id: s.id,
      reference: s.reference,
      date: s.saleDate,
      customerName: s.customerName,
      items: s.items.map((i) => ({
        name: i.product.name,
        quantity: i.quantity,
        revenue: toNumber(i.sellingPrice) * i.quantity,
      })),
      total: s.items.reduce((sum, i) => sum + toNumber(i.sellingPrice) * i.quantity, 0),
    })),
    chart,
  };
}
