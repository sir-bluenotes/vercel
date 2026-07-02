"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saleSchema } from "@/lib/validation";
import { consumeFifo } from "@/lib/fifo";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

function revalidateSales() {
  revalidatePath("/sales");
  revalidatePath("/inventory");
  revalidatePath("/products");
  revalidatePath("/stock-take");
  revalidatePath("/profit-loss");
  revalidatePath("/dashboard");
}

/**
 * Record a sale. Inventory is deducted automatically and COGS is computed from
 * FIFO cost layers, so profit is always based on what the stock actually cost.
 * The user never touches inventory numbers directly.
 */
export async function createSale(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;

  const saleDate = new Date(data.saleDate);
  if (Number.isNaN(saleDate.getTime())) return fail("Invalid sale date.");

  // Sum required quantity per product (an item can appear more than once).
  const need = new Map<string, number>();
  for (const item of data.items) {
    need.set(item.productId, (need.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = [...need.keys()];

  const [layerSums, products] = await Promise.all([
    prisma.costLayer.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, remaining: { gt: 0 } },
      _sum: { remaining: true },
    }),
    prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } }),
  ]);
  const availMap = new Map(layerSums.map((l) => [l.productId, l._sum.remaining ?? 0]));
  const nameMap = new Map(products.map((p) => [p.id, p.name]));

  if (products.length !== productIds.length) return fail("One or more products no longer exist.");

  for (const [productId, qty] of need) {
    const available = availMap.get(productId) ?? 0;
    if (available < qty) {
      return fail(`Not enough stock for ${nameMap.get(productId)}: need ${qty}, only ${available} available.`);
    }
  }

  const reference = `SL-${Date.now().toString(36).toUpperCase()}`;

  await prisma.$transaction(async (tx) => {
    const sale = await tx.sale.create({
      data: {
        saleDate,
        reference,
        customerName: data.customerName?.trim() || null,
        paymentMethod: data.paymentMethod,
        notes: data.notes?.trim() || null,
      },
    });

    for (const item of data.items) {
      const { cogs, consumptions } = await consumeFifo(tx, item.productId, item.quantity);
      const revenue = Math.round(item.sellingPrice * item.quantity * 100) / 100;

      const saleItem = await tx.saleItem.create({
        data: {
          saleId: sale.id,
          productId: item.productId,
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
          cogs,
        },
      });

      await tx.costConsumption.createMany({
        data: consumptions.map((c) => ({
          saleItemId: saleItem.id,
          costLayerId: c.costLayerId,
          quantity: c.quantity,
          unitCost: c.unitCost,
        })),
      });

      await tx.profitRecord.create({
        data: {
          saleItemId: saleItem.id,
          date: saleDate,
          revenue,
          cogs,
          grossProfit: Math.round((revenue - cogs) * 100) / 100,
        },
      });

      await tx.inventoryMovement.create({
        data: {
          productId: item.productId,
          type: "SALE",
          quantity: -item.quantity,
          reason: "Sale",
          reference,
          date: saleDate,
        },
      });

      await tx.product.update({
        where: { id: item.productId },
        data: {
          quantityInStock: { decrement: item.quantity },
          inventory: { update: { quantityOnHand: { decrement: item.quantity } } },
        },
      });
    }
  });

  revalidateSales();
  return ok("Sale recorded");
}

/**
 * Reverse a sale (mistake correction). Restores each consumed FIFO layer,
 * logs a RETURN movement for the audit trail, then removes the sale.
 */
export async function voidSale(saleId: string): Promise<ActionResult> {
  await requireUser();
  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: { items: { include: { consumptions: true } } },
  });
  if (!sale) return fail("Sale not found.");

  await prisma.$transaction(async (tx) => {
    for (const item of sale.items) {
      // Return the units to the exact layers they came from.
      for (const c of item.consumptions) {
        await tx.costLayer.update({
          where: { id: c.costLayerId },
          data: { remaining: { increment: c.quantity } },
        });
      }
      await tx.inventoryMovement.create({
        data: {
          productId: item.productId,
          type: "RETURN",
          quantity: item.quantity,
          reason: "Sale voided",
          reference: sale.reference,
        },
      });
      await tx.product.update({
        where: { id: item.productId },
        data: {
          quantityInStock: { increment: item.quantity },
          inventory: { update: { quantityOnHand: { increment: item.quantity } } },
        },
      });
    }
    // Cascades remove sale items, cost consumptions and profit records.
    await tx.sale.delete({ where: { id: saleId } });
  });

  revalidateSales();
  return ok("Sale reversed");
}
