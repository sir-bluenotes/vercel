"use client";

import * as React from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { purchaseSchema, NO_SUPPLIER } from "@/lib/validation";
import { createPurchase } from "@/lib/actions/purchases";
import { formatMoney } from "@/lib/currency";
import type { ProductOption } from "@/lib/queries/catalogue";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function PurchaseFormDialog({
  open,
  onOpenChange,
  products,
  suppliers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductOption[];
  suppliers: { id: string; name: string }[];
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(purchaseSchema),
    defaultValues: {
      supplierId: NO_SUPPLIER,
      purchaseDate: today(),
      reference: "",
      notes: "",
      items: [{ productId: "", quantity: 1, unitCost: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  React.useEffect(() => {
    if (open) {
      reset({
        supplierId: NO_SUPPLIER,
        purchaseDate: today(),
        reference: "",
        notes: "",
        items: [{ productId: "", quantity: 1, unitCost: 0 }],
      });
    }
  }, [open, reset]);

  const items = watch("items");
  const total = (items ?? []).reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitCost) || 0),
    0
  );

  async function onSubmit(values: unknown) {
    const res = await createPurchase(values);
    if (res.ok) {
      toast.success(res.message ?? "Purchase recorded");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Record purchase</DialogTitle>
          <DialogDescription>
            Stock received from a supplier. Each line creates a permanent cost layer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Supplier</Label>
              <Controller
                control={control}
                name="supplierId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Supplier" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_SUPPLIER}>No supplier</SelectItem>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchaseDate">Purchase date</Label>
              <Input id="purchaseDate" type="date" {...register("purchaseDate")} />
              {errors.purchaseDate && <p className="text-xs font-medium text-destructive">{errors.purchaseDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reference">Reference (optional)</Label>
              <Input id="reference" placeholder="Auto if blank" {...register("reference")} />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: 1, unitCost: 0 })}>
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>

            <div className="space-y-2">
              {fields.map((field, i) => (
                <div key={field.id} className="grid grid-cols-12 items-start gap-2">
                  <div className="col-span-6">
                    <Controller
                      control={control}
                      name={`items.${i}.productId`}
                      render={({ field: f }) => (
                        <Select
                          value={f.value}
                          onValueChange={(v) => {
                            f.onChange(v);
                            const p = products.find((pr) => pr.id === v);
                            if (p) setValue(`items.${i}.unitCost`, p.currentCost);
                          }}
                        >
                          <SelectTrigger><SelectValue placeholder="Choose product" /></SelectTrigger>
                          <SelectContent>
                            {products.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} ({p.sku})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.items?.[i]?.productId && (
                      <p className="mt-1 text-xs font-medium text-destructive">
                        {errors.items[i]?.productId?.message}
                      </p>
                    )}
                  </div>
                  <div className="col-span-2">
                    <Input type="number" min="1" step="1" placeholder="Qty" {...register(`items.${i}.quantity`)} />
                  </div>
                  <div className="col-span-3">
                    <Input type="number" min="0" step="0.01" placeholder="Unit cost" {...register(`items.${i}.unitCost`)} />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      onClick={() => fields.length > 1 && remove(i)}
                      disabled={fields.length <= 1}
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            {errors.items?.message && (
              <p className="text-xs font-medium text-destructive">{errors.items.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" placeholder="Delivery note, batch info…" {...register("notes")} />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3">
            <span className="text-sm text-muted-foreground">Total purchase cost</span>
            <span className="text-lg font-bold">{formatMoney(total)}</span>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Record purchase
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
