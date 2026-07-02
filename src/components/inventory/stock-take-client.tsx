"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, ClipboardCheck, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { adjustStock } from "@/lib/actions/inventory";
import { formatNumber } from "@/lib/currency";
import { cn } from "@/lib/utils";
import type { StockTakeRow } from "@/lib/queries/inventory";

export function StockTakeClient({ rows }: { rows: StockTakeRow[] }) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [counts, setCounts] = React.useState<Record<string, string>>({});
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return rows;
    return rows.filter((r) => `${r.name} ${r.sku} ${r.categoryName}`.toLowerCase().includes(n));
  }, [rows, q]);

  function actualFor(r: StockTakeRow) {
    const raw = counts[r.id];
    return raw === undefined || raw === "" ? r.expected : Number(raw);
  }

  async function reconcile(r: StockTakeRow) {
    const actual = actualFor(r);
    if (actual === r.expected) {
      toast.info("Count already matches — nothing to adjust.");
      return;
    }
    setSavingId(r.id);
    const res = await adjustStock({ productId: r.id, actualCount: actual, reason: "Stock-take" });
    setSavingId(null);
    if (res.ok) {
      toast.success(res.message ?? "Adjusted");
      setCounts((c) => ({ ...c, [r.id]: "" }));
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  const discrepancies = filtered.filter((r) => actualFor(r) !== r.expected).length;

  return (
    <div>
      <PageHeader title="Stock Take" description="Count physical stock and reconcile any differences.">
        {discrepancies > 0 && <Badge variant="warning">{discrepancies} discrepancy(ies)</Badge>}
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="Nothing to count" description="Add products and stock first." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Purchased</TableHead>
                  <TableHead className="text-right">Sold</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Actual count</TableHead>
                  <TableHead className="text-right">Difference</TableHead>
                  <TableHead className="w-[110px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
                  const actual = actualFor(r);
                  const diff = actual - r.expected;
                  const changed = diff !== 0;
                  return (
                    <TableRow key={r.id} className={cn(changed && "bg-amber-50/60 dark:bg-amber-950/20")}>
                      <TableCell>
                        <div className="font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground">{r.sku} · {r.categoryName}</div>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatNumber(r.purchased)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatNumber(r.sold)}</TableCell>
                      <TableCell className="text-right font-medium">{formatNumber(r.expected)}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          min="0"
                          className="ml-auto h-8 w-24 text-right"
                          placeholder={String(r.expected)}
                          value={counts[r.id] ?? ""}
                          onChange={(e) => setCounts((c) => ({ ...c, [r.id]: e.target.value }))}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        {changed ? (
                          <span className={cn("font-semibold", diff > 0 ? "text-emerald-600" : "text-red-600")}>
                            {diff > 0 ? "+" : ""}{formatNumber(diff)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant={changed ? "default" : "outline"}
                          disabled={!changed || savingId === r.id}
                          onClick={() => reconcile(r)}
                          className="w-full"
                        >
                          {savingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          Reconcile
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
