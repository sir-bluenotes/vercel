"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { supplierSchema, type SupplierInput } from "@/lib/validation";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

function clean(v?: string) {
  return v && v.trim().length ? v.trim() : null;
}

export async function createSupplier(input: SupplierInput): Promise<ActionResult> {
  await requireUser();
  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const d = parsed.data;

  await prisma.supplier.create({
    data: {
      name: d.name,
      phone: clean(d.phone),
      email: clean(d.email),
      address: clean(d.address),
      notes: clean(d.notes),
    },
  });
  revalidatePath("/suppliers");
  return ok("Supplier added");
}

export async function updateSupplier(id: string, input: SupplierInput): Promise<ActionResult> {
  await requireUser();
  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const d = parsed.data;

  await prisma.supplier.update({
    where: { id },
    data: {
      name: d.name,
      phone: clean(d.phone),
      email: clean(d.email),
      address: clean(d.address),
      notes: clean(d.notes),
    },
  });
  revalidatePath("/suppliers");
  revalidatePath(`/suppliers/${id}`);
  return ok("Supplier updated");
}

export async function deleteSupplier(id: string): Promise<ActionResult> {
  await requireUser();
  const [productCount, purchaseCount] = await Promise.all([
    prisma.product.count({ where: { supplierId: id } }),
    prisma.purchase.count({ where: { supplierId: id } }),
  ]);
  if (productCount > 0 || purchaseCount > 0) {
    return fail(
      "This supplier is linked to products or purchases. Reassign them before deleting."
    );
  }
  await prisma.supplier.delete({ where: { id } });
  revalidatePath("/suppliers");
  return ok("Supplier deleted");
}
