"use client";

import * as React from "react";
import { Search, Boxes, Wallet, TrendingUp, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { StatCard } from "@/components/stat-card";
import { StockBadge } from "@/components/status-badge";
import { DataPagination } from "@/components/data-pagination";
import { formatMoney, formatNumber } from "@/lib/currency";
import { stockLevel } from "@/lib/stock";
import type { InventoryRow } from "@/lib/queries/inventory";

const PAGE_SIZE = 12;
type SortKey = "name" | "value-desc" | "qty-asc" | "qty-desc" | "revenue-desc";

export function InventoryClient({ rows }: { rows: InventoryRow[] }) {
  const [q, setQ] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [level, setLevel] = React.useState("all");
  const [sort, setSort] = React.useState<SortKey>("name");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [q, category, level, sort]);

  const categories = React.useMemo(() => {
    const map = new Map<string, string>();
    rows.forEach((r) => map.set(r.categoryId, r.categoryName));
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [rows]);

  const totals = React.useMemo(() => {
    return {
      value: rows.reduce((s, r) => s + r.stockValue, 0),
      potential: rows.reduce((s, r) => s + r.potentialRevenue, 0),
      low: rows.filter((r) => stockLevel(r.quantityInStock, r.minStockLevel) === "low").length,
      out: rows.filter((r) => r.quantityInStock <= 0).length,
    };
  }, [rows]);

  const filtered = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (category !== "all" && r.categoryId !== category) return false;
      if (level !== "all" && stockLevel(r.quantityInStock, r.minStockLevel) !== level) return false;
      if (n && !`${r.name} ${r.sku} ${r.categoryName}`.toLowerCase().includes(n)) return false;
      return true;
    });
    out = [...out].sort((a, b) => {
      switch (sort) {
        case "value-desc": return b.stockValue - a.stockValue;
        case "qty-asc": return a.quantityInStock - b.quantityInStock;
        case "qty-desc": return b.quantityInStock - a.quantityInStock;
        case "revenue-desc": return b.potentialRevenue - a.potentialRevenue;
        default: return a.name.localeCompare(b.name);
      }
    });
    return out;
  }, [rows, q, category, level, sort]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader title="Inventory" description="Live stock levels, values and potential revenue." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Inventory Value" value={formatMoney(totals.value)} hint="at layered cost" icon={Wallet} accent="blue" />
        <StatCard label="Potential Revenue" value={formatMoney(totals.potential)} hint="if all sold" icon={TrendingUp} accent="green" />
        <StatCard label="Low Stock" value={formatNumber(totals.low)} hint="at or below minimum" icon={AlertTriangle} accent="amber" />
        <StatCard label="Out of Stock" value={formatNumber(totals.out)} icon={Boxes} accent="red" />
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-8" placeholder="Search inventory…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map(([id, name]) => (
                    <SelectItem key={id} value={id}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All levels</SelectItem>
                  <SelectItem value="ok">In stock</SelectItem>
                  <SelectItem value="low">Low stock</SelectItem>
                  <SelectItem value="out">Out of stock</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name (A–Z)</SelectItem>
                  <SelectItem value="value-desc">Value (high → low)</SelectItem>
                  <SelectItem value="qty-asc">Qty (low → high)</SelectItem>
                  <SelectItem value="qty-desc">Qty (high → low)</SelectItem>
                  <SelectItem value="revenue-desc">Potential (high → low)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={Boxes} title="No matching stock" description="Try a different search or filter." />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock value</TableHead>
                    <TableHead className="text-right">Potential</TableHead>
                    <TableHead>Level</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground">{r.sku}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.categoryName}</TableCell>
                      <TableCell className="text-right font-medium">{formatNumber(r.quantityInStock)}</TableCell>
                      <TableCell className="text-right">{formatMoney(r.supplierCost)}</TableCell>
                      <TableCell className="text-right">{formatMoney(r.sellingPrice)}</TableCell>
                      <TableCell className="text-right">{formatMoney(r.stockValue)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatMoney(r.potentialRevenue)}</TableCell>
                      <TableCell><StockBadge quantity={r.quantityInStock} minLevel={r.minStockLevel} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataPagination page={page} pageCount={pageCount} total={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
