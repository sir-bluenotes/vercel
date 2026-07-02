import "server-only";
import { startOfMonth, subMonths, eachMonthOfInterval, isSameMonth, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export async function getProfitAndLoss() {
  const monthsBack = 5;
  const rangeStart = startOfMonth(subMonths(new Date(), monthsBack));

  const [agg, costLayers, monthlyRecords, saleItems] = await Promise.all([
    prisma.profitRecord.aggregate({ _sum: { revenue: true, cogs: true, grossProfit: true } }),
    prisma.costLayer.findMany({
      where: { remaining: { gt: 0 } },
      select: { remaining: true, unitCost: true },
    }),
    prisma.profitRecord.findMany({
      where: { date: { gte: rangeStart } },
      select: { date: true, revenue: true, grossProfit: true },
    }),
    prisma.saleItem.findMany({
      select: {
        quantity: true,
        sellingPrice: true,
        cogs: true,
        product: { select: { name: true, category: { select: { name: true } } } },
      },
    }),
  ]);

  const revenue = toNumber(agg._sum.revenue);
  const cogs = toNumber(agg._sum.cogs);
  const grossProfit = toNumber(agg._sum.grossProfit);
  const inventoryValue =
    Math.round(costLayers.reduce((s, l) => s + l.remaining * toNumber(l.unitCost), 0) * 100) / 100;
  const expenses = 0; // placeholder for operating expenses
  const netProfit = grossProfit - expenses;
  const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

  // Monthly revenue + profit series
  const months = eachMonthOfInterval({ start: rangeStart, end: new Date() });
  const monthly = months.map((m) => {
    const recs = monthlyRecords.filter((r) => isSameMonth(r.date, m));
    return {
      month: format(m, "MMM yy"),
      revenue: Math.round(recs.reduce((s, r) => s + toNumber(r.revenue), 0)),
      profit: Math.round(recs.reduce((s, r) => s + toNumber(r.grossProfit), 0)),
    };
  });

  // Revenue by category + top products
  const catMap = new Map<string, { revenue: number; profit: number }>();
  const prodMap = new Map<string, { revenue: number; qty: number; profit: number }>();
  for (const it of saleItems) {
    const rev = toNumber(it.sellingPrice) * it.quantity;
    const profit = rev - toNumber(it.cogs);
    const cat = it.product.category.name;
    const c = catMap.get(cat) ?? { revenue: 0, profit: 0 };
    c.revenue += rev;
    c.profit += profit;
    catMap.set(cat, c);
    const p = prodMap.get(it.product.name) ?? { revenue: 0, qty: 0, profit: 0 };
    p.revenue += rev;
    p.qty += it.quantity;
    p.profit += profit;
    prodMap.set(it.product.name, p);
  }

  const categories = [...catMap.entries()]
    .map(([name, v]) => ({ name, revenue: Math.round(v.revenue), profit: Math.round(v.profit) }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = [...prodMap.entries()]
    .map(([name, v]) => ({ name, revenue: Math.round(v.revenue), qty: v.qty, profit: Math.round(v.profit) }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  return {
    revenue,
    cogs,
    grossProfit,
    expenses,
    netProfit,
    inventoryValue,
    margin,
    monthly,
    categories,
    topProducts,
  };
}
