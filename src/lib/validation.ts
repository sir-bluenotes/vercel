import { z } from "zod";

// Shared enums (kept in sync with prisma/schema.prisma)
export const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE", "DISCONTINUED"] as const;
export const PAYMENT_METHODS = ["CASH", "MPESA", "CARD", "BANK_TRANSFER", "CREDIT"] as const;

export const PAYMENT_METHOD_LABELS: Record<(typeof PAYMENT_METHODS)[number], string> = {
  CASH: "Cash",
  MPESA: "M-Pesa",
  CARD: "Card",
  BANK_TRANSFER: "Bank Transfer",
  CREDIT: "Credit",
};

// A Select can't use "" as a value, so "none" is the sentinel for "no supplier".
export const NO_SUPPLIER = "none";

// ── Category ─────────────────────────────────────────────────────
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
});

// ── Supplier ─────────────────────────────────────────────────────
export const supplierSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});
export type SupplierInput = z.infer<typeof supplierSchema>;

// ── Product ──────────────────────────────────────────────────────
const productBase = {
  name: z.string().trim().min(1, "Name is required").max(120),
  sku: z.string().trim().min(1, "SKU is required").max(40),
  categoryId: z.string().min(1, "Choose a category"),
  supplierId: z.string().default(NO_SUPPLIER),
  sellingPrice: z.coerce.number().min(0, "Must be 0 or more"),
  currentCost: z.coerce.number().min(0, "Must be 0 or more"),
  minStockLevel: z.coerce.number().int("Whole number").min(0),
  status: z.enum(PRODUCT_STATUSES).default("ACTIVE"),
};

export const productCreateSchema = z.object({
  ...productBase,
  openingStock: z.coerce.number().int("Whole number").min(0).default(0),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

export const productUpdateSchema = z.object({
  id: z.string().min(1),
  ...productBase,
});
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

// ── Purchase ─────────────────────────────────────────────────────
export const purchaseItemSchema = z.object({
  productId: z.string().min(1, "Choose a product"),
  quantity: z.coerce.number().int("Whole number").min(1, "At least 1"),
  unitCost: z.coerce.number().min(0, "Must be 0 or more"),
});

export const purchaseSchema = z.object({
  supplierId: z.string().default(NO_SUPPLIER),
  purchaseDate: z.string().min(1, "Choose a date"),
  reference: z.string().trim().max(60).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  items: z.array(purchaseItemSchema).min(1, "Add at least one product"),
});
export type PurchaseInput = z.infer<typeof purchaseSchema>;

// ── Sale ─────────────────────────────────────────────────────────
export const saleItemSchema = z.object({
  productId: z.string().min(1, "Choose a product"),
  quantity: z.coerce.number().int("Whole number").min(1, "At least 1"),
  sellingPrice: z.coerce.number().min(0, "Must be 0 or more"),
});

export const saleSchema = z.object({
  saleDate: z.string().min(1, "Choose a date"),
  customerName: z.string().trim().max(120).optional().or(z.literal("")),
  paymentMethod: z.enum(PAYMENT_METHODS).default("CASH"),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  items: z.array(saleItemSchema).min(1, "Add at least one product"),
});
export type SaleInput = z.infer<typeof saleSchema>;

// ── Stock adjustment / stock-take ────────────────────────────────
export const adjustmentSchema = z.object({
  productId: z.string().min(1),
  actualCount: z.coerce.number().int("Whole number").min(0),
  reason: z.string().trim().max(200).optional().or(z.literal("")),
});
export type AdjustmentInput = z.infer<typeof adjustmentSchema>;
