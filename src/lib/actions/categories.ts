"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { categorySchema } from "@/lib/validation";
import { ok, fail, type ActionResult } from "@/lib/actions/types";

export async function createCategory(input: { name: string }): Promise<ActionResult> {
  await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const exists = await prisma.category.findUnique({ where: { name: parsed.data.name } });
  if (exists) return fail("A category with that name already exists.");

  await prisma.category.create({ data: { name: parsed.data.name } });
  revalidatePath("/products");
  return ok("Category created");
}

export async function renameCategory(id: string, input: { name: string }): Promise<ActionResult> {
  await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);

  const clash = await prisma.category.findFirst({
    where: { name: parsed.data.name, NOT: { id } },
  });
  if (clash) return fail("Another category already uses that name.");

  await prisma.category.update({ where: { id }, data: { name: parsed.data.name } });
  revalidatePath("/products");
  return ok("Category renamed");
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireUser();
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return fail(`This category has ${count} product(s). Move or delete them first.`);
  }
  await prisma.category.delete({ where: { id } });
  revalidatePath("/products");
  return ok("Category deleted");
}
