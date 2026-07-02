import "server-only";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export async function globalSearch(query: string) {
  const q = query.trim();
  if (!q) return { products: [], suppliers: [], categories: [] };

  const [products, suppliers, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 25,
      orderBy: { name: "asc" },
      include: { category: { select: { name: true } } },
    }),
    prisma.supplier.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 15,
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.category.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      take: 15,
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
  ]);

  return {
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryName: p.category.name,
      sellingPrice: toNumber(p.sellingPrice),
      quantityInStock: p.quantityInStock,
    })),
    suppliers: suppliers.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      productCount: s._count.products,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      productCount: c._count.products,
    })),
  };
}
