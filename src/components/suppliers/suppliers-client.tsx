"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Pencil, Trash2, Users, Phone, Mail } from "lucide-react";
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
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { SupplierFormDialog } from "@/components/suppliers/supplier-form-dialog";
import { deleteSupplier } from "@/lib/actions/suppliers";
import type { SupplierRow } from "@/lib/queries/catalogue";

export function SuppliersClient({ suppliers }: { suppliers: SupplierRow[] }) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SupplierRow | undefined>();
  const [deleting, setDeleting] = React.useState<SupplierRow | undefined>();

  const filtered = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return suppliers;
    return suppliers.filter((s) =>
      `${s.name} ${s.phone ?? ""} ${s.email ?? ""}`.toLowerCase().includes(n)
    );
  }, [suppliers, q]);

  async function confirmDelete() {
    if (!deleting) return;
    const res = await deleteSupplier(deleting.id);
    if (res.ok) {
      toast.success(res.message ?? "Deleted");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div>
      <PageHeader title="Suppliers" description="Everyone you buy stock from.">
        <Button
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add supplier
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="relative mb-4 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search suppliers…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No suppliers found"
              description={suppliers.length === 0 ? "Add the suppliers you buy from." : "Try a different search."}
              action={
                suppliers.length === 0 ? (
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus className="h-4 w-4" /> Add supplier
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="text-right">Products</TableHead>
                  <TableHead className="text-right">Purchases</TableHead>
                  <TableHead className="w-[90px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link href={`/suppliers/${s.id}`} className="font-medium hover:underline">
                        {s.name}
                      </Link>
                      {s.address && <div className="text-xs text-muted-foreground">{s.address}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-sm text-muted-foreground">
                        {s.phone && <div className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {s.phone}</div>}
                        {s.email && <div className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {s.email}</div>}
                        {!s.phone && !s.email && <span>—</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">{s.productCount}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">{s.purchaseCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => {
                            setEditing(s);
                            setFormOpen(true);
                          }}
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => setDeleting(s)}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <SupplierFormDialog open={formOpen} onOpenChange={setFormOpen} supplier={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Delete "${deleting?.name}"?`}
        description="Suppliers linked to products or purchases can't be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
