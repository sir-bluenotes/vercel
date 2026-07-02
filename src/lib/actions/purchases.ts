"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { purchaseSchema, NO_SUPPLIER } from "@/lib/validation";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

/**
 * Record a stock purchase. This is the ONLY place stock enters the system.
 * Each line item creates:
 *   - a PurchaseItem (permanent record — purchases are never deleted)
 *   - a CostLayer (unitCost + remaining) that FIFO sales later consume
 *   - an InventoryMovement (PURCHASE, audit trail)
 * and increments the product's stock. currentCost is updated to the latest
 * unit cost for display, but old cost layers are preserved for profit accuracy.
 */
export async function createPurchase(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;

  const supplierId = data.supplierId === NO_SUPPLIER ? null : data.supplierId;
  const purchaseDate = new Date(data.purchaseDate);
  if (Number.isNaN(purchaseDate.getTime())) return fail("Invalid purchase date.");

  const reference =
    data.reference && data.reference.trim().length
      ? data.reference.trim()
      : `PO-${Date.now().toString(36).toUpperCase()}`;

  // Validate that every product exists before writing.
  const productIds = [...new Set(data.items.map((i) => i.productId))];
  const found = await prisma.product.count({ where: { id: { in: productIds } } });
  if (found !== productIds.length) return fail("One or more products no longer exist.");

  await prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.create({
      data: {
        supplierId,
        purchaseDate,
        reference,
        notes: data.notes?.trim() || null,
      },
    });

    for (const item of data.items) {
      const purchaseItem = await tx.purchaseItem.create({
        data: {
          purchaseId: purchase.id,
          productId: item.productId,
          quantity: item.quantity,
          unitCost: item.unitCost,
        },
      });

      await tx.costLayer.create({
        data: {
          productId: item.productId,
          purchaseItemId: purchaseItem.id,
          unitCost: item.unitCost,
          quantity: item.quantity,
          remaining: item.quantity,
          createdAt: purchaseDate, // FIFO ordering key
        },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: item.productId,
          type: "PURCHASE",
          quantity: item.quantity,
          reason: "Stock received",
          reference,
          date: purchaseDate,
        },
      });

      await tx.product.update({
        where: { id: item.productId },
        data: {
          quantityInStock: { increment: item.quantity },
          currentCost: item.unitCost,
          inventory: { update: { quantityOnHand: { increment: item.quantity } } },
        },
      });
    }
  });

  revalidatePath("/purchases");
  revalidatePath("/inventory");
  revalidatePath("/products");
  revalidatePath("/dashboard");
  return ok("Purchase recorded");
}
