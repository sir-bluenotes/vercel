import Link from "next/link";
import { Package, Users, FolderTree, SearchX } from "lucide-react";
import { globalSearch } from "@/lib/queries/search";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { formatMoney, formatNumber } from "@/lib/currency";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const { products, suppliers, categories } = await globalSearch(q);
  const total = products.length + suppliers.length + categories.length;

  return (
    <div>
      <PageHeader
        title="Search"
        description={q ? `${total} result(s) for “${q}”` : "Search across products, suppliers and categories."}
      />

      {!q ? (
        <EmptyState icon={SearchX} title="Type a search" description="Use the search box in the top bar." />
      ) : total === 0 ? (
        <EmptyState icon={SearchX} title="No results" description={`Nothing matched “${q}”.`} />
      ) : (
        <div className="space-y-6">
          {products.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-4 w-4 text-blue-600" /> Products
                  <Badge variant="secondary">{products.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                {products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products?q=${encodeURIComponent(p.sku)}`}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.sku} · {p.categoryName}</div>
                    </div>
                    <div className="text-right text-sm">
                      <div className="font-medium">{formatMoney(p.sellingPrice)}</div>
                      <div className="text-xs text-muted-foreground">{formatNumber(p.quantityInStock)} in stock</div>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {suppliers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-blue-600" /> Suppliers
                  <Badge variant="secondary">{suppliers.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                {suppliers.map((s) => (
                  <Link
                    key={s.id}
                    href={`/suppliers/${s.id}`}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.email ?? s.phone ?? "—"}</div>
                    </div>
                    <Badge variant="secondary">{s.productCount} products</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {categories.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FolderTree className="h-4 w-4 text-blue-600" /> Categories
                  <Badge variant="secondary">{categories.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <Badge key={c.id} variant="outline" className="px-3 py-1 text-sm">
                    {c.name} · {c.productCount}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
