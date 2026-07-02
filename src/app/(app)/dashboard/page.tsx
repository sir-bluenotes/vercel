import Link from "next/link";
import { format } from "date-fns";
import {
  Boxes,
  Package,
  ShoppingCart,
  Wallet,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { getDashboardData } from "@/lib/queries/dashboard";
import { formatMoney, formatNumber } from "@/lib/currency";
import { StatCard } from "@/components/stat-card";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const d = await getDashboardData();

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Current Stock" value={formatNumber(d.currentStock)} hint="pieces on hand" icon={Boxes} accent="blue" />
        <StatCard label="Total Products" value={formatNumber(d.totalProducts)} hint="active catalogue" icon={Package} accent="slate" />
        <StatCard label="Today's Sales" value={formatNumber(d.todaysSalesCount)} hint={`${formatMoney(d.todaysRevenue)} revenue`} icon={ShoppingCart} accent="green" />
        <StatCard label="Revenue (all time)" value={formatMoney(d.totalRevenue)} icon={Wallet} accent="blue" />
        <StatCard label="Profit (all time)" value={formatMoney(d.totalProfit)} hint="FIFO gross profit" icon={TrendingUp} accent="green" />
        <StatCard label="Inventory Value" value={formatMoney(d.inventoryValue)} hint="at layered cost" icon={Boxes} accent="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sales graph */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Sales &amp; Profit</CardTitle>
              <p className="text-sm text-muted-foreground">Last 14 days</p>
            </div>
            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-chart-1)]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-chart-2)]" /> Profit
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <RevenueChart data={d.chart} />
          </CardContent>
        </Card>

        {/* Low stock */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Low Stock
            </CardTitle>
            {d.lowStockCount > 0 && <Badge variant="warning">{d.lowStockCount}</Badge>}
          </CardHeader>
          <CardContent className="space-y-2">
            {d.lowStock.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                All products are above their minimum level. 🎉
              </p>
            ) : (
              d.lowStock.map((p) => (
                <Link
                  key={p.id}
                  href={`/products?q=${encodeURIComponent(p.sku)}`}
                  className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category.name} · {p.sku}</p>
                  </div>
                  <Badge variant={p.quantityInStock === 0 ? "destructive" : "warning"}>
                    {p.quantityInStock} left
                  </Badge>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent sales */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Sales</CardTitle>
          <Link href="/sales" className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
            View all <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {d.recentSales.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No sales recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.recentSales.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.reference ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{format(s.date, "MMM d, yyyy")}</TableCell>
                    <TableCell className="max-w-[220px] truncate">
                      {s.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{s.customerName ?? "Walk-in"}</TableCell>
                    <TableCell className="text-right font-semibold">{formatMoney(s.total)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
