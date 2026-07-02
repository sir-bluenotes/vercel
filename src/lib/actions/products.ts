"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { productCreateSchema, productUpdateSchema, NO_SUPPLIER } from "@/lib/validation";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

function revalidateCatalogue() {
  revalidatePath("/products");
  revalidatePath("/inventory");
  revalidatePath("/dashboard");
}

export async function createProduct(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = productCreateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;

  const skuClash = await prisma.product.findUnique({ where: { sku: data.sku } });
  if (skuClash) return fail("That SKU is already in use.");

  const supplierId = data.supplierId === NO_SUPPLIER ? null : data.supplierId;

  await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: data.name,
        sku: data.sku,
        categoryId: data.categoryId,
        supplierId,
        sellingPrice: data.sellingPrice,
        currentCost: data.currentCost,
        minStockLevel: data.minStockLevel,
        status: data.status,
        quantityInStock: data.openingStock,
        inventory: { create: { quantityOnHand: data.openingStock } },
      },
    });

    // Opening stock becomes the first FIFO cost layer so profit stays correct.
    if (data.openingStock > 0) {
      await tx.costLayer.create({
        data: {
          productId: product.id,
          unitCost: data.currentCost,
          quantity: data.openingStock,
          remaining: data.openingStock,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          type: "PURCHASE",
          quantity: data.openingStock,
          reason: "Opening stock",
        },
      });
    }
  });

  revalidateCatalogue();
  return ok("Product created");
}

export async function updateProduct(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = productUpdateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;

  const skuClash = await prisma.product.findFirst({
    where: { sku: data.sku, NOT: { id: data.id } },
  });
  if (skuClash) return fail("That SKU is already in use by another product.");

  const supplierId = data.supplierId === NO_SUPPLIER ? null : data.supplierId;

  // Note: stock is never edited here — it only changes via purchases/sales/adjustments.
  await prisma.product.update({
    where: { id: data.id },
    data: {
      name: data.name,
      sku: data.sku,
      categoryId: data.categoryId,
      supplierId,
      sellingPrice: data.sellingPrice,
      currentCost: data.currentCost,
      minStockLevel: data.minStockLevel,
      status: data.status,
    },
  });

  revalidateCatalogue();
  return ok("Product updated");
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  await requireUser();

  // Preserve history: a product that has been purchased or sold can't be deleted.
  const [saleCount, purchaseCount] = await Promise.all([
    prisma.saleItem.count({ where: { productId: id } }),
    prisma.purchaseItem.count({ where: { productId: id } }),
  ]);
  if (saleCount > 0 || purchaseCount > 0) {
    return fail(
      "This product has purchase or sales history. Set its status to Discontinued instead of deleting."
    );
  }

  // Otherwise clean up its opening-stock artifacts and remove it.
  await prisma.$transaction([
    prisma.costLayer.deleteMany({ where: { productId: id } }),
    prisma.inventoryMovement.deleteMany({ where: { productId: id } }),
    prisma.product.delete({ where: { id } }),
  ]);

  revalidateCatalogue();
  return ok("Product deleted");
}
