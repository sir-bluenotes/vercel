"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  productCreateSchema,
  PRODUCT_STATUSES,
  NO_SUPPLIER,
} from "@/lib/validation";
import { createProduct, updateProduct } from "@/lib/actions/products";
import type { ProductRow, CategoryRow, SupplierRow } from "@/lib/queries/catalogue";

type FormValues = {
  name: string;
  sku: string;
  categoryId: string;
  supplierId: string;
  sellingPrice: string;
  currentCost: string;
  minStockLevel: string;
  status: (typeof PRODUCT_STATUSES)[number];
  openingStock: string;
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  DISCONTINUED: "Discontinued",
};

function defaults(product?: ProductRow): FormValues {
  return {
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    categoryId: product?.categoryId ?? "",
    supplierId: product?.supplierId ?? NO_SUPPLIER,
    sellingPrice: product ? String(product.sellingPrice) : "",
    currentCost: product ? String(product.currentCost) : "",
    minStockLevel: product ? String(product.minStockLevel) : "10",
    status: (product?.status as FormValues["status"]) ?? "ACTIVE",
    openingStock: "0",
  };
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  suppliers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductRow;
  categories: CategoryRow[];
  suppliers: SupplierRow[];
}) {
  const router = useRouter();
  const isEdit = !!product;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(productCreateSchema),
    defaultValues: defaults(product),
  });

  React.useEffect(() => {
    if (open) reset(defaults(product));
  }, [open, product, reset]);

  async function onSubmit(values: FormValues) {
    const result = isEdit
      ? await updateProduct({ id: product!.id, ...values })
      : await createProduct(values);

    if (result.ok) {
      toast.success(result.message ?? "Saved");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  const err = (msg?: string) =>
    msg ? <p className="text-xs font-medium text-destructive">{msg}</p> : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the catalogue details. Stock is changed through purchases and sales."
              : "Add a new product to your catalogue."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Product name</Label>
              <Input id="name" placeholder="e.g. Plastic Bucket 20L" {...register("name")} />
              {err(errors.name?.message)}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sku">SKU</Label>
              <Input id="sku" placeholder="e.g. STG-001" {...register("sku")} />
              {err(errors.sku?.message)}
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {err(errors.categoryId?.message)}
            </div>

            <div className="space-y-2">
              <Label>Supplier</Label>
              <Controller
                control={control}
                name="supplierId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_SUPPLIER}>No supplier</SelectItem>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRODUCT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentCost">Supplier cost (KES)</Label>
              <Input id="currentCost" type="number" step="0.01" min="0" {...register("currentCost")} />
              {err(errors.currentCost?.message)}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sellingPrice">Selling price (KES)</Label>
              <Input id="sellingPrice" type="number" step="0.01" min="0" {...register("sellingPrice")} />
              {err(errors.sellingPrice?.message)}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minStockLevel">Minimum stock level</Label>
              <Input id="minStockLevel" type="number" step="1" min="0" {...register("minStockLevel")} />
              {err(errors.minStockLevel?.message)}
            </div>

            {!isEdit && (
              <div className="space-y-2">
                <Label htmlFor="openingStock">Opening stock (optional)</Label>
                <Input id="openingStock" type="number" step="1" min="0" {...register("openingStock")} />
                <p className="text-xs text-muted-foreground">
                  Creates the first cost layer at the supplier cost above.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Add product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
