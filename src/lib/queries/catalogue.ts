import "server-only";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/currency";

export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  supplierId: string | null;
  supplierName: string | null;
  sellingPrice: number;
  currentCost: number;
  quantityInStock: number;
  minStockLevel: number;
  status: string;
  createdAt: string;
}

export async function getProducts(): Promise<ProductRow[]> {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      supplier: { select: { name: true } },
    },
  });

  return products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    categoryId: p.categoryId,
    categoryName: p.category.name,
    supplierId: p.supplierId,
    supplierName: p.supplier?.name ?? null,
    sellingPrice: toNumber(p.sellingPrice),
    currentCost: toNumber(p.currentCost),
    quantityInStock: p.quantityInStock,
    minStockLevel: p.minStockLevel,
    status: p.status,
    createdAt: p.createdAt.toISOString(),
  }));
}

export interface CategoryRow {
  id: string;
  name: string;
  productCount: number;
}

export async function getCategories(): Promise<CategoryRow[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    productCount: c._count.products,
  }));
}

export interface SupplierRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  productCount: number;
  purchaseCount: number;
}

export async function getSuppliers(): Promise<SupplierRow[]> {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true, purchases: true } } },
  });
  return suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    phone: s.phone,
    email: s.email,
    address: s.address,
    notes: s.notes,
    productCount: s._count.products,
    purchaseCount: s._count.purchases,
  }));
}

export async function getSupplierDetail(id: string) {
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: {
      products: {
        orderBy: { name: "asc" },
        include: { category: { select: { name: true } } },
      },
      _count: { select: { purchases: true } },
    },
  });
  if (!supplier) return null;

  return {
    id: supplier.id,
    name: supplier.name,
    phone: supplier.phone,
    email: supplier.email,
    address: supplier.address,
    notes: supplier.notes,
    purchaseCount: supplier._count.purchases,
    products: supplier.products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryName: p.category.name,
      sellingPrice: toNumber(p.sellingPrice),
      currentCost: toNumber(p.currentCost),
      quantityInStock: p.quantityInStock,
      minStockLevel: p.minStockLevel,
      status: p.status,
    })),
  };
}

/** Lightweight product options for pickers (purchases, sales, adjustments). */
export async function getProductOptions() {
  const products = await prisma.product.findMany({
    where: { status: { not: "DISCONTINUED" } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      sku: true,
      sellingPrice: true,
      currentCost: true,
      quantityInStock: true,
    },
  });
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    sellingPrice: toNumber(p.sellingPrice),
    currentCost: toNumber(p.currentCost),
    quantityInStock: p.quantityInStock,
  }));
}

export type ProductOption = Awaited<ReturnType<typeof getProductOptions>>[number];
