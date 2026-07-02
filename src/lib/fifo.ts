import type { Prisma, PrismaClient } from "@prisma/client";
import { toNumber } from "@/lib/currency";

// A Prisma transaction client (the object passed to prisma.$transaction).
type Tx = Prisma.TransactionClient | PrismaClient;

export class InsufficientStockError extends Error {
  constructor(public productId: string, public requested: number, public available: number) {
    super(`Insufficient stock for product ${productId}: requested ${requested}, available ${available}`);
    this.name = "InsufficientStockError";
  }
}

export interface ConsumedLayer {
  costLayerId: string;
  quantity: number;
  unitCost: number;
}

export interface ConsumeResult {
  cogs: number;
  consumptions: ConsumedLayer[];
}

/**
 * Consume `quantity` units of a product from its cost layers, oldest first
 * (FIFO), decrementing each layer's `remaining`. Returns the total cost of
 * goods sold and the per-layer breakdown. Does NOT create sale rows or touch
 * stock counts — the caller composes those in the same transaction.
 *
 * Must be called inside a transaction to stay consistent with the stock write.
 */
export async function consumeFifo(tx: Tx, productId: string, quantity: number): Promise<ConsumeResult> {
  if (quantity <= 0) return { cogs: 0, consumptions: [] };

  const layers = await tx.costLayer.findMany({
    where: { productId, remaining: { gt: 0 } },
    orderBy: { createdAt: "asc" }, // oldest first
  });

  const available = layers.reduce((sum, l) => sum + l.remaining, 0);
  if (available < quantity) {
    throw new InsufficientStockError(productId, quantity, available);
  }

  const consumptions: ConsumedLayer[] = [];
  let cogs = 0;
  let toTake = quantity;

  for (const layer of layers) {
    if (toTake <= 0) break;
    const take = Math.min(layer.remaining, toTake);
    const unitCost = toNumber(layer.unitCost);

    await tx.costLayer.update({
      where: { id: layer.id },
      data: { remaining: { decrement: take } },
    });

    consumptions.push({ costLayerId: layer.id, quantity: take, unitCost });
    cogs += take * unitCost;
    toTake -= take;
  }

  // Round to cents to avoid floating drift accumulating in COGS.
  cogs = Math.round(cogs * 100) / 100;
  return { cogs, consumptions };
}

/** Total unsold units still held across a product's cost layers. */
export async function fifoAvailable(tx: Tx, productId: string): Promise<number> {
  const agg = await tx.costLayer.aggregate({
    where: { productId, remaining: { gt: 0 } },
    _sum: { remaining: true },
  });
  return agg._sum.remaining ?? 0;
}

/** Value of remaining stock at layered cost (for inventory valuation). */
export async function fifoStockValue(tx: Tx, productId: string): Promise<number> {
  const layers = await tx.costLayer.findMany({
    where: { productId, remaining: { gt: 0 } },
    select: { remaining: true, unitCost: true },
  });
  const value = layers.reduce((sum, l) => sum + l.remaining * toNumber(l.unitCost), 0);
  return Math.round(value * 100) / 100;
}
