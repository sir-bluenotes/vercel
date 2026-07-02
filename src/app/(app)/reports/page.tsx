import Link from "next/link";
import { Truck, ShoppingCart, Boxes, TrendingUp, FileSpreadsheet, FileText } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const reports = [
  { type: "purchases", title: "Purchase Report", desc: "Every stock purchase, line by line with unit costs.", icon: Truck },
  { type: "sales", title: "Sales Report", desc: "All sales with revenue, COGS and profit per line.", icon: ShoppingCart },
  { type: "inventory", title: "Inventory Report", desc: "Current stock, values and potential revenue.", icon: Boxes },
  { type: "profit", title: "Profit Report", desc: "Per-product profitability and margins.", icon: TrendingUp },
] as const;

export default function ReportsPage() {
  return (
    <div>
      <PageHeader title="Reports" description="Export your data as CSV or Excel." />

      <div className="grid gap-4 sm:grid-cols-2">
        {reports.map((r) => (
          <Card key={r.type}>
            <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <r.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">{r.title}</h3>
                  <p className="text-sm text-muted-foreground">{r.desc}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/api/reports/${r.type}?format=csv`} prefetch={false}>
                    <FileText className="h-4 w-4" /> CSV
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/api/reports/${r.type}?format=xlsx`} prefetch={false}>
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
