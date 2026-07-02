"use client";

import * as React from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Plus, Search, ShoppingCart, Eye, RotateCcw } from "lucide-react";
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
  DialogFooter,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataPagination } from "@/components/data-pagination";
import { SaleFormDialog } from "@/components/sales/sale-form-dialog";
import { voidSale } from "@/lib/actions/sales";
import { formatMoney, formatNumber } from "@/lib/currency";
import { PAYMENT_METHOD_LABELS } from "@/lib/validation";
import { useRouter } from "next/navigation";
import type { SaleRow } from "@/lib/queries/sales";
import type { ProductOption } from "@/lib/queries/catalogue";

const PAGE_SIZE = 10;

export function SalesClient({
  sales,
  products,
}: {
  sales: SaleRow[];
  products: ProductOption[];
}) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [formOpen, setFormOpen] = React.useState(false);
  const [detail, setDetail] = React.useState<SaleRow | undefined>();
  const [voiding, setVoiding] = React.useState<SaleRow | undefined>();

  React.useEffect(() => setPage(1), [q]);

  const filtered = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return sales;
    return sales.filter((s) =>
      `${s.reference ?? ""} ${s.customerName ?? ""} ${s.items.map((i) => i.productName).join(" ")}`
        .toLowerCase()
        .includes(n)
    );
  }, [sales, q]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function confirmVoid() {
    if (!voiding) return;
    const res = await voidSale(voiding.id);
    if (res.ok) {
      toast.success(res.message ?? "Reversed");
      setDetail(undefined);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div>
      <PageHeader title="Sales" description="Record every sale — stock and profit update automatically.">
        <Button onClick={() => setFormOpen(true)} disabled={products.length === 0}>
          <Plus className="h-4 w-4" /> Record sale
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search reference, customer, product…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No sales yet"
              description={products.length === 0 ? "Add and stock products first, then record a sale." : "Record your first sale to start tracking profit."}
              action={products.length > 0 ? <Button onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Record sale</Button> : undefined}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((s) => (
                    <TableRow key={s.id} className="cursor-pointer" onClick={() => setDetail(s)}>
                      <TableCell className="font-medium">{s.reference ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{format(new Date(s.date), "MMM d, yyyy")}</TableCell>
                      <TableCell>{s.customerName ?? <span className="text-muted-foreground">Walk-in</span>}</TableCell>
                      <TableCell><Badge variant="secondary">{PAYMENT_METHOD_LABELS[s.paymentMethod as keyof typeof PAYMENT_METHOD_LABELS] ?? s.paymentMethod}</Badge></TableCell>
                      <TableCell className="text-right">{formatNumber(s.totalQuantity)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatMoney(s.revenue)}</TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600">{formatMoney(s.profit)}</TableCell>
                      <TableCell><Eye className="h-4 w-4 text-muted-foreground" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataPagination page={page} pageCount={pageCount} total={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <SaleFormDialog open={formOpen} onOpenChange={setFormOpen} products={products} />

      {/* Detail */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.reference ?? "Sale"}</DialogTitle>
            <DialogDescription>
              {detail && `${format(new Date(detail.date), "MMMM d, yyyy")} · ${detail.customerName ?? "Walk-in"}`}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">COGS</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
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
                      <TableCell className="text-right">{formatMoney(it.sellingPrice)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatMoney(it.cogs)}</TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">{formatMoney(it.lineProfit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <Stat label="Revenue" value={formatMoney(detail.revenue)} />
                <Stat label="COGS" value={formatMoney(detail.cogs)} />
                <Stat label="Profit" value={formatMoney(detail.profit)} accent />
              </div>
              {detail.notes && <p className="mt-3 text-sm text-muted-foreground">{detail.notes}</p>}
              <DialogFooter className="mt-4">
                <Button variant="outline" className="text-destructive" onClick={() => setVoiding(detail)}>
                  <RotateCcw className="h-4 w-4" /> Reverse sale
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!voiding}
        onOpenChange={(o) => !o && setVoiding(undefined)}
        title="Reverse this sale?"
        description="Stock will be returned to inventory and the sale removed. Use this only to correct a mistake."
        confirmLabel="Reverse sale"
        destructive
        onConfirm={confirmVoid}
      />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-lg font-bold ${accent ? "text-emerald-600" : ""}`}>{value}</div>
    </div>
  );
}
