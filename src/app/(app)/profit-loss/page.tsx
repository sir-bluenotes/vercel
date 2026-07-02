import { Wallet, TrendingUp, Boxes, Percent, Receipt } from "lucide-react";
import { getProfitAndLoss } from "@/lib/queries/analytics";
import { formatMoney } from "@/lib/currency";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonthlyChart, CategoryChart, TopProductsChart } from "@/components/charts/pnl-charts";

export const dynamic = "force-dynamic";

export default async function ProfitLossPage() {
  const d = await getProfitAndLoss();

  const statement: { label: string; value: number; bold?: boolean; muted?: boolean }[] = [
    { label: "Revenue", value: d.revenue },
    { label: "Cost of Goods Sold (FIFO)", value: -d.cogs, muted: true },
    { label: "Gross Profit", value: d.grossProfit, bold: true },
    { label: "Operating Expenses", value: -d.expenses, muted: true },
    { label: "Net Profit", value: d.netProfit, bold: true },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Profit & Loss" description="Revenue, cost and profit — costed with FIFO." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Revenue" value={formatMoney(d.revenue)} icon={Wallet} accent="blue" />
        <StatCard label="Cost of Goods Sold" value={formatMoney(d.cogs)} icon={Receipt} accent="slate" />
        <StatCard label="Gross Profit" value={formatMoney(d.grossProfit)} icon={TrendingUp} accent="green" />
        <StatCard label="Net Profit" value={formatMoney(d.netProfit)} hint="after expenses" icon={TrendingUp} accent="green" />
        <StatCard label="Inventory Value" value={formatMoney(d.inventoryValue)} icon={Boxes} accent="amber" />
        <StatCard label="Profit Margin" value={`${d.margin.toFixed(1)}%`} icon={Percent} accent="blue" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Sales &amp; Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyChart data={d.monthly} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>P&amp;L Statement</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {statement.map((row) => (
                <div key={row.label} className="flex items-center justify-between py-3">
                  <span className={row.bold ? "font-semibold" : row.muted ? "text-muted-foreground" : ""}>
                    {row.label}
                  </span>
                  <span className={`tabular-nums ${row.bold ? "text-lg font-bold" : ""} ${row.value < 0 ? "text-muted-foreground" : ""}`}>
                    {formatMoney(row.value)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <CategoryChart data={d.categories} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            <TopProductsChart data={d.topProducts} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
