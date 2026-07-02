import { getProducts, getCategories, getSuppliers } from "@/lib/queries/catalogue";
import { ProductsClient } from "@/components/products/products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const [products, categories, suppliers] = await Promise.all([
    getProducts(),
    getCategories(),
    getSuppliers(),
  ]);

  return (
    <ProductsClient
      products={products}
      categories={categories}
      suppliers={suppliers}
      initialQuery={q ?? ""}
    />
  );
}
