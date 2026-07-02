import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Mail, MapPin, StickyNote, Package } from "lucide-react";
import { getSupplierDetail } from "@/lib/queries/catalogue";
import { formatMoney, formatNumber } from "@/lib/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProductStatusBadge, StockBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function SupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supplier = await getSupplierDetail(id);
  if (!supplier) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-2 -ml-2">
          <Link href="/suppliers">
            <ArrowLeft className="h-4 w-4" /> Back to suppliers
          </Link>
        </Button>
        <h2 className="text-2xl font-bold tracking-tight">{supplier.name}</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row icon={Phone} label="Phone" value={supplier.phone} />
            <Row icon={Mail} label="Email" value={supplier.email} />
            <Row icon={MapPin} label="Address" value={supplier.address} />
            <Row icon={StickyNote} label="Notes" value={supplier.notes} />
            <div className="pt-2 text-muted-foreground">
              {formatNumber(supplier.purchaseCount)} purchase(s) on record
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Products supplied</CardTitle>
          </CardHeader>
          <CardContent>
            {supplier.products.length === 0 ? (
              <EmptyState icon={Package} title="No products" description="No products are linked to this supplier yet." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {supplier.products.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.sku}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                      <TableCell className="text-right">{formatMoney(p.currentCost)}</TableCell>
                      <TableCell className="text-right">{formatMoney(p.sellingPrice)}</TableCell>
                      <TableCell className="text-right">
                        <div className="font-medium">{formatNumber(p.quantityInStock)}</div>
                        <div className="mt-1"><StockBadge quantity={p.quantityInStock} minLevel={p.minStockLevel} /></div>
                      </TableCell>
                      <TableCell><ProductStatusBadge status={p.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone;
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div>{value || "—"}</div>
      </div>
    </div>
  );
}
