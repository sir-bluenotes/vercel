"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { adjustmentSchema } from "@/lib/validation";
import { consumeFifo } from "@/lib/fifo";
import { toNumber } from "@/lib/currency";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

/**
 * Reconcile system stock to a physically-counted actual value (stock-take).
 * Keeps FIFO layers consistent:
 *   - surplus (found more) → new cost layer at current cost
 *   - shortage (found less) → consume oldest layers for the shortfall
 * Records an ADJUSTMENT movement either way for the audit trail.
 */
export async function adjustStock(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = adjustmentSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { productId, actualCount, reason } = parsed.data;

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return fail("Product not found.");

  const delta = actualCount - product.quantityInStock;
  if (delta === 0) return ok("No change — counts already match.");

  const unitCost = toNumber(product.currentCost);

  await prisma.$transaction(async (tx) => {
    if (delta > 0) {
      await tx.costLayer.create({
        data: { productId, unitCost, quantity: delta, remaining: delta },
      });
    } else {
      await consumeFifo(tx, productId, -delta);
    }

    await tx.inventoryMovement.create({
      data: {
        productId,
        type: "ADJUSTMENT",
        quantity: delta,
        reason: reason?.trim() || "Stock-take adjustment",
      },
    });

    await tx.product.update({
      where: { id: productId },
      data: {
        quantityInStock: actualCount,
        inventory: { update: { quantityOnHand: actualCount, lastCountedAt: new Date() } },
      },
    });
  });

  revalidatePath("/inventory");
  revalidatePath("/stock-take");
  revalidatePath("/products");
  revalidatePath("/dashboard");
  return ok(delta > 0 ? `Added ${delta} unit(s)` : `Removed ${-delta} unit(s)`);
}
