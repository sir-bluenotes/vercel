import { PrismaClient, MovementType, PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ── tiny helpers ────────────────────────────────────────────────
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const round2 = (n: number) => Math.round(n * 100) / 100;
const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

// ── catalogue definitions ───────────────────────────────────────
const CATEGORIES = [
  "Kitchenware",
  "Cleaning",
  "Bathroom",
  "Laundry",
  "Storage",
  "Electronics",
  "Plastic Ware",
];

// name, category, base supplier cost (KES), margin
const PRODUCTS: [string, string, number, number][] = [
  ["Cooking Pot 24cm", "Kitchenware", 450, 0.4],
  ["Frying Pan 28cm", "Kitchenware", 520, 0.42],
  ["Kitchen Knife Set", "Kitchenware", 380, 0.5],
  ["Chopping Board", "Kitchenware", 180, 0.55],
  ["Serving Spoon Set", "Kitchenware", 140, 0.6],
  ["Mixing Bowl 3L", "Kitchenware", 210, 0.45],
  ["Sufuria Set (5pc)", "Kitchenware", 1200, 0.35],
  ["Water Jug 2L", "Kitchenware", 160, 0.5],
  ["Cheese Grater", "Kitchenware", 130, 0.6],
  ["Rolling Pin", "Kitchenware", 110, 0.6],
  ["Dishwashing Liquid 750ml", "Cleaning", 95, 0.5],
  ["Multi-Surface Cleaner 1L", "Cleaning", 140, 0.45],
  ["Bleach 1L", "Cleaning", 85, 0.5],
  ["Scouring Pads (5pk)", "Cleaning", 60, 0.7],
  ["Toilet Cleaner 500ml", "Cleaning", 120, 0.45],
  ["Glass Cleaner 500ml", "Cleaning", 130, 0.45],
  ["Floor Cleaner 2L", "Cleaning", 220, 0.4],
  ["Sponge Pack (6pk)", "Cleaning", 70, 0.7],
  ["Bath Towel", "Bathroom", 350, 0.45],
  ["Soap Dish", "Bathroom", 60, 0.7],
  ["Toothbrush Holder", "Bathroom", 80, 0.65],
  ["Shower Curtain", "Bathroom", 280, 0.5],
  ["Bath Mat", "Bathroom", 240, 0.5],
  ["Plastic Basin 30L", "Bathroom", 190, 0.5],
  ["Toilet Brush", "Bathroom", 110, 0.6],
  ["Laundry Detergent 1kg", "Laundry", 180, 0.4],
  ["Fabric Softener 1L", "Laundry", 160, 0.45],
  ["Washing Powder 2kg", "Laundry", 320, 0.38],
  ["Clothes Pegs (50pk)", "Laundry", 90, 0.6],
  ["Laundry Basket", "Laundry", 380, 0.45],
  ["Drying Rack", "Laundry", 650, 0.4],
  ["Storage Box 20L", "Storage", 250, 0.45],
  ["Storage Box 50L", "Storage", 480, 0.4],
  ["Plastic Bucket 20L", "Storage", 250, 0.3],
  ["Bucket with Lid 10L", "Storage", 180, 0.4],
  ["Stackable Crate", "Storage", 320, 0.42],
  ["Under-bed Storage", "Storage", 420, 0.45],
  ["LED Bulb 9W", "Electronics", 120, 0.55],
  ["Extension Cable 4-way", "Electronics", 380, 0.45],
  ["Rechargeable Torch", "Electronics", 260, 0.5],
  ["Wall Socket", "Electronics", 150, 0.5],
  ["Electric Kettle 1.7L", "Electronics", 950, 0.35],
  ["Iron Box", "Electronics", 1100, 0.35],
  ["Food Container Set", "Plastic Ware", 220, 0.5],
  ["Water Bottle 1L", "Plastic Ware", 90, 0.6],
  ["Plastic Plates (6pk)", "Plastic Ware", 160, 0.5],
  ["Plastic Cups (6pk)", "Plastic Ware", 130, 0.55],
  ["Cutlery Tray", "Plastic Ware", 110, 0.6],
  ["Basin 30L", "Plastic Ware", 200, 0.45],
  ["Jerrycan 20L", "Plastic Ware", 240, 0.4],
];

const SUPPLIERS = [
  "Nairobi Household Distributors",
  "Mombasa Wholesale Ltd",
  "Kenya Plastics Co.",
  "Eastleigh Trading",
  "Rift Valley Suppliers",
  "Coastal Home Goods",
  "Gikomba Bulk Traders",
  "Thika Road Wholesalers",
  "Lakeside Distributors",
  "Central Kenya Imports",
];

const SKU_PREFIX: Record<string, string> = {
  Kitchenware: "KIT",
  Cleaning: "CLN",
  Bathroom: "BTH",
  Laundry: "LND",
  Storage: "STG",
  Electronics: "ELC",
  "Plastic Ware": "PLW",
};

async function main() {
  console.log("Clearing existing data…");
  // Delete in FK-safe order.
  await prisma.costConsumption.deleteMany();
  await prisma.profitRecord.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.costLayer.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchase.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // ── owner ──
  console.log("Creating owner account…");
  await prisma.user.create({
    data: {
      email: "owner@stockflow.app",
      name: "Business Owner",
      passwordHash: await bcrypt.hash("password123", 10),
    },
  });

  // ── categories ──
  console.log("Creating categories…");
  const categoryByName = new Map<string, string>();
  for (const name of CATEGORIES) {
    const c = await prisma.category.create({ data: { name } });
    categoryByName.set(name, c.id);
  }

  // ── suppliers ──
  console.log("Creating suppliers…");
  const supplierIds: string[] = [];
  for (let i = 0; i < SUPPLIERS.length; i++) {
    const s = await prisma.supplier.create({
      data: {
        name: SUPPLIERS[i],
        phone: `+2547${rand(10, 99)}${rand(100000, 999999)}`,
        email: `sales@${SUPPLIERS[i].toLowerCase().replace(/[^a-z]+/g, "")}.co.ke`,
        address: `${pick(["Industrial Area", "Nairobi CBD", "Mombasa Road", "Thika Road"])}, Kenya`,
        notes: pick(["Reliable, pays 30-day terms", "Bulk discounts available", "Weekly delivery", ""]),
      },
    });
    supplierIds.push(s.id);
  }

  // ── products ──
  console.log("Creating products…");
  const skuCounters: Record<string, number> = {};
  const products: { id: string; sellingPrice: number; currentCost: number }[] = [];
  const stockMap = new Map<string, number>();

  for (const [name, cat, baseCost, margin] of PRODUCTS) {
    const prefix = SKU_PREFIX[cat];
    skuCounters[prefix] = (skuCounters[prefix] ?? 0) + 1;
    const sku = `${prefix}-${String(skuCounters[prefix]).padStart(3, "0")}`;
    const sellingPrice = round2(baseCost * (1 + margin));

    const p = await prisma.product.create({
      data: {
        name,
        sku,
        categoryId: categoryByName.get(cat)!,
        supplierId: pick(supplierIds),
        sellingPrice,
        currentCost: baseCost,
        quantityInStock: 0,
        minStockLevel: rand(8, 25),
        createdAt: daysAgo(rand(150, 200)),
        inventory: { create: { quantityOnHand: 0 } },
      },
    });
    products.push({ id: p.id, sellingPrice, currentCost: baseCost });
    stockMap.set(p.id, 0);
  }

  // ── purchases (build FIFO cost layers) ──
  console.log("Creating purchases + cost layers…");
  const productCostBase = new Map(products.map((p) => [p.id, p.currentCost]));

  for (let i = 0; i < 20; i++) {
    const purchaseDate = daysAgo(rand(30, 170));
    const supplierId = pick(supplierIds);
    const purchase = await prisma.purchase.create({
      data: {
        supplierId,
        purchaseDate,
        createdAt: purchaseDate,
        reference: `PO-${String(i + 1).padStart(4, "0")}`,
        notes: pick(["Monthly restock", "Bulk order", "Fast-moving items", ""]),
      },
    });

    const itemCount = rand(3, 6);
    const chosen = new Set<string>();
    for (let j = 0; j < itemCount; j++) {
      const product = pick(products);
      if (chosen.has(product.id)) continue;
      chosen.add(product.id);

      const quantity = rand(40, 200);
      // Supplier cost drifts ±15% around the base, so different layers differ.
      const base = productCostBase.get(product.id)!;
      const unitCost = round2(base * (1 + (rand(-15, 20) / 100)));

      const item = await prisma.purchaseItem.create({
        data: { purchaseId: purchase.id, productId: product.id, quantity, unitCost },
      });

      await prisma.costLayer.create({
        data: {
          productId: product.id,
          purchaseItemId: item.id,
          unitCost,
          quantity,
          remaining: quantity,
          createdAt: purchaseDate, // FIFO ordering key
        },
      });

      await prisma.inventoryMovement.create({
        data: {
          productId: product.id,
          type: MovementType.PURCHASE,
          quantity,
          reason: "Stock received",
          reference: purchase.reference,
          date: purchaseDate,
          createdAt: purchaseDate,
        },
      });

      await prisma.product.update({
        where: { id: product.id },
        data: {
          quantityInStock: { increment: quantity },
          currentCost: unitCost, // latest cost snapshot
        },
      });
      await prisma.inventory.update({
        where: { productId: product.id },
        data: { quantityOnHand: { increment: quantity } },
      });
      stockMap.set(product.id, (stockMap.get(product.id) ?? 0) + quantity);
    }
  }

  // ── sales (FIFO consumption) ──
  console.log("Creating sales with FIFO costing…");
  const sellable = products.filter((p) => (stockMap.get(p.id) ?? 0) > 0);
  const payments = [
    PaymentMethod.CASH,
    PaymentMethod.MPESA,
    PaymentMethod.MPESA,
    PaymentMethod.CARD,
    PaymentMethod.BANK_TRANSFER,
  ];
  const customers = ["Walk-in", "Mama Njeri", "Kiosk Duka", "Grace W.", "John K.", "Retail Shop", null, null];

  let salesMade = 0;
  let attempts = 0;
  while (salesMade < 100 && attempts < 500) {
    attempts++;
    const product = pick(sellable);
    const available = stockMap.get(product.id) ?? 0;
    if (available <= 0) continue;

    const quantity = Math.min(available, rand(1, 30));
    const saleDate = daysAgo(rand(1, 150));

    // FIFO consume: read oldest layers, decrement remaining, accumulate COGS.
    const layers = await prisma.costLayer.findMany({
      where: { productId: product.id, remaining: { gt: 0 } },
      orderBy: { createdAt: "asc" },
    });
    let toTake = quantity;
    let cogs = 0;
    const plan: { costLayerId: string; quantity: number; unitCost: number }[] = [];
    for (const layer of layers) {
      if (toTake <= 0) break;
      const take = Math.min(layer.remaining, toTake);
      const unitCost = Number(layer.unitCost);
      await prisma.costLayer.update({ where: { id: layer.id }, data: { remaining: { decrement: take } } });
      plan.push({ costLayerId: layer.id, quantity: take, unitCost });
      cogs += take * unitCost;
      toTake -= take;
    }
    cogs = round2(cogs);
    const revenue = round2(quantity * product.sellingPrice);

    const sale = await prisma.sale.create({
      data: {
        saleDate,
        createdAt: saleDate,
        reference: `SL-${String(salesMade + 1).padStart(4, "0")}`,
        customerName: pick(customers),
        paymentMethod: pick(payments),
      },
    });

    const saleItem = await prisma.saleItem.create({
      data: {
        saleId: sale.id,
        productId: product.id,
        quantity,
        sellingPrice: product.sellingPrice,
        cogs,
      },
    });

    for (const c of plan) {
      await prisma.costConsumption.create({ data: { saleItemId: saleItem.id, ...c } });
    }

    await prisma.profitRecord.create({
      data: {
        saleItemId: saleItem.id,
        date: saleDate,
        revenue,
        cogs,
        grossProfit: round2(revenue - cogs),
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        productId: product.id,
        type: MovementType.SALE,
        quantity: -quantity,
        reason: "Sale",
        reference: sale.reference,
        date: saleDate,
        createdAt: saleDate,
      },
    });

    await prisma.product.update({
      where: { id: product.id },
      data: { quantityInStock: { decrement: quantity } },
    });
    await prisma.inventory.update({
      where: { productId: product.id },
      data: { quantityOnHand: { decrement: quantity } },
    });
    stockMap.set(product.id, available - quantity);
    salesMade++;
  }

  console.log(
    `Done: ${CATEGORIES.length} categories, ${SUPPLIERS.length} suppliers, ${PRODUCTS.length} products, 20 purchases, ${salesMade} sales.`
  );
  console.log("Login → owner@stockflow.app / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
