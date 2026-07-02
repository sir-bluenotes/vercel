"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, FolderCog, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { ProductStatusBadge, StockBadge } from "@/components/status-badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataPagination } from "@/components/data-pagination";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { ManageCategoriesDialog } from "@/components/products/manage-categories-dialog";
import { deleteProduct } from "@/lib/actions/products";
import { formatMoney, formatNumber } from "@/lib/currency";
import type { ProductRow, CategoryRow, SupplierRow } from "@/lib/queries/catalogue";

const PAGE_SIZE = 10;
type SortKey = "name" | "stock-asc" | "stock-desc" | "price-desc" | "price-asc";

export function ProductsClient({
  products,
  categories,
  suppliers,
  initialQuery = "",
}: {
  products: ProductRow[];
  categories: CategoryRow[];
  suppliers: SupplierRow[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [q, setQ] = React.useState(initialQuery);
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sort, setSort] = React.useState<SortKey>("name");
  const [page, setPage] = React.useState(1);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ProductRow | undefined>();
  const [deleting, setDeleting] = React.useState<ProductRow | undefined>();
  const [manageOpen, setManageOpen] = React.useState(false);

  React.useEffect(() => setPage(1), [q, categoryFilter, statusFilter, sort]);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    let rows = products.filter((p) => {
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (needle) {
        const hay = `${p.name} ${p.sku} ${p.categoryName} ${p.supplierName ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    rows = [...rows].sort((a, b) => {
      switch (sort) {
        case "stock-asc": return a.quantityInStock - b.quantityInStock;
        case "stock-desc": return b.quantityInStock - a.quantityInStock;
        case "price-desc": return b.sellingPrice - a.sellingPrice;
        case "price-asc": return a.sellingPrice - b.sellingPrice;
        default: return a.name.localeCompare(b.name);
      }
    });
    return rows;
  }, [products, q, categoryFilter, statusFilter, sort]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openAdd() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(p: ProductRow) {
    setEditing(p);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleting) return;
    const res = await deleteProduct(deleting.id);
    if (res.ok) {
      toast.success(res.message ?? "Deleted");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div>
      <PageHeader title="Products" description="Your household product catalogue.">
        <Button variant="outline" onClick={() => setManageOpen(true)}>
          <FolderCog className="h-4 w-4" /> Categories
        </Button>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add product
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-6">
          {/* Toolbar */}
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Search by name, SKU, category…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                  <SelectItem value="DISCONTINUED">Discontinued</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name (A–Z)</SelectItem>
                  <SelectItem value="stock-asc">Stock (low → high)</SelectItem>
                  <SelectItem value="stock-desc">Stock (high → low)</SelectItem>
                  <SelectItem value="price-desc">Price (high → low)</SelectItem>
                  <SelectItem value="price-asc">Price (low → high)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No products found"
              description={products.length === 0 ? "Add your first product to get started." : "Try adjusting your search or filters."}
              action={products.length === 0 ? <Button onClick={openAdd}><Plus className="h-4 w-4" /> Add product</Button> : undefined}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[90px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.sku}{p.supplierName ? ` · ${p.supplierName}` : ""}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                      <TableCell className="text-right">{formatMoney(p.currentCost)}</TableCell>
                      <TableCell className="text-right">{formatMoney(p.sellingPrice)}</TableCell>
                      <TableCell className="text-right">
                        <div className="font-medium">{formatNumber(p.quantityInStock)}</div>
                        <div className="mt-1"><StockBadge quantity={p.quantityInStock} minLevel={p.minStockLevel} /></div>
                      </TableCell>
                      <TableCell><ProductStatusBadge status={p.status} /></TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(p)} aria-label="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => setDeleting(p)} aria-label="Delete">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataPagination
                page={page}
                pageCount={pageCount}
                total={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editing}
        categories={categories}
        suppliers={suppliers}
      />
      <ManageCategoriesDialog open={manageOpen} onOpenChange={setManageOpen} categories={categories} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Delete "${deleting?.name}"?`}
        description="This can't be undone. Products with purchase or sales history can't be deleted — discontinue them instead."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
