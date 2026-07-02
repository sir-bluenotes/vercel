"use client";

import * as React from "react";
import { format } from "date-fns";
import { Plus, Search, Truck, Eye, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { DataPagination } from "@/components/data-pagination";
import { PurchaseFormDialog } from "@/components/purchases/purchase-form-dialog";
import { formatMoney, formatNumber } from "@/lib/currency";
import type { PurchaseRow } from "@/lib/queries/purchases";
import type { ProductOption } from "@/lib/queries/catalogue";

const PAGE_SIZE = 10;

export function PurchasesClient({
  purchases,
  products,
  suppliers,
}: {
  purchases: PurchaseRow[];
  products: ProductOption[];
  suppliers: { id: string; name: string }[];
}) {
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [detail, setDetail] = React.useState<PurchaseRow | undefined>();

  React.useEffect(() => setPage(1), [q]);

  const filtered = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return purchases;
    return purchases.filter((p) =>
      `${p.reference ?? ""} ${p.supplierName ?? ""}`.toLowerCase().includes(n)
    );
  }, [purchases, q]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader title="Purchases" description="Stock received from suppliers. This history is permanent.">
        <Button onClick={() => setFormOpen(true)} disabled={products.length === 0}>
          <Plus className="h-4 w-4" /> Record purchase
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-8" placeholder="Search reference or supplier…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <Lock className="h-3 w-3" /> Purchases can't be edited or deleted
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No purchases yet"
              description={products.length === 0 ? "Add products first, then record your first stock purchase." : "Record a purchase to add stock and create cost layers."}
              action={products.length > 0 ? <Button onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Record purchase</Button> : undefined}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead className="text-right">Total cost</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer" onClick={() => setDetail(p)}>
                      <TableCell className="font-medium">{p.reference ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{format(new Date(p.date), "MMM d, yyyy")}</TableCell>
                      <TableCell>{p.supplierName ?? <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-right"><Badge variant="secondary">{p.itemCount}</Badge></TableCell>
                      <TableCell className="text-right">{formatNumber(p.totalQuantity)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatMoney(p.totalCost)}</TableCell>
                      <TableCell>
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataPagination page={page} pageCount={pageCount} total={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <PurchaseFormDialog open={formOpen} onOpenChange={setFormOpen} products={products} suppliers={suppliers} />

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.reference ?? "Purchase"}</DialogTitle>
            <DialogDescription>
              {detail && `${format(new Date(detail.date), "MMMM d, yyyy")}${detail.supplierName ? ` · ${detail.supplierName}` : ""}`}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit cost</TableHead>
                    <TableHead className="text-right">Line total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.items.map((it, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <div className="font-medium">{it.productName}</div>
                        <div className="text-xs text-muted-foreground">{it.sku}</div>
                      </TableCell>
                      <TableCell className="text-right">{formatNumber(it.quantity)}</TableCell>
                      <TableCell className="text-right">{formatMoney(it.unitCost)}</TableCell>
                      <TableCell className="text-right font-medium">{formatMoney(it.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold">{formatMoney(detail.totalCost)}</span>
              </div>
              {detail.notes && <p className="mt-3 text-sm text-muted-foreground">{detail.notes}</p>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
