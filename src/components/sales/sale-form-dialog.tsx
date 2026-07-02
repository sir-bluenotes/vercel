"use client";

import * as React from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, AlertTriangle } from "lucide-react";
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
import { saleSchema, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/validation";
import { createSale } from "@/lib/actions/sales";
import { formatMoney, formatNumber } from "@/lib/currency";
import type { ProductOption } from "@/lib/queries/catalogue";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const empty = () => ({
  saleDate: today(),
  customerName: "",
  paymentMethod: "CASH" as const,
  notes: "",
  items: [{ productId: "", quantity: 1, sellingPrice: 0 }],
});

export function SaleFormDialog({
  open,
  onOpenChange,
  products,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: ProductOption[];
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
  } = useForm({ resolver: zodResolver(saleSchema), defaultValues: empty() });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  React.useEffect(() => {
    if (open) reset(empty());
  }, [open, reset]);

  const items = watch("items");
  const revenue = (items ?? []).reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.sellingPrice) || 0),
    0
  );

  function stockFor(productId: string) {
    return products.find((p) => p.id === productId)?.quantityInStock ?? 0;
  }

  async function onSubmit(values: unknown) {
    const res = await createSale(values);
    if (res.ok) {
      toast.success(res.message ?? "Sale recorded");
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
          <DialogTitle>Record sale</DialogTitle>
          <DialogDescription>
            Stock is deducted automatically and profit is calculated using FIFO cost.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="saleDate">Sale date</Label>
              <Input id="saleDate" type="date" {...register("saleDate")} />
              {errors.saleDate && <p className="text-xs font-medium text-destructive">{errors.saleDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer (optional)</Label>
              <Input id="customerName" placeholder="Walk-in" {...register("customerName")} />
            </div>
            <div className="space-y-2">
              <Label>Payment method</Label>
              <Controller
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYMENT_METHODS.map((m) => (
                        <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: "", quantity: 1, sellingPrice: 0 })}>
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>

            <div className="space-y-2">
              {fields.map((field, i) => {
                const pid = items?.[i]?.productId ?? "";
                const qty = Number(items?.[i]?.quantity) || 0;
                const available = stockFor(pid);
                const over = pid && qty > available;
                return (
                  <div key={field.id}>
                    <div className="grid grid-cols-12 items-start gap-2">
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
                                if (p) setValue(`items.${i}.sellingPrice`, p.sellingPrice);
                              }}
                            >
                              <SelectTrigger><SelectValue placeholder="Choose product" /></SelectTrigger>
                              <SelectContent>
                                {products.map((p) => (
                                  <SelectItem key={p.id} value={p.id} disabled={p.quantityInStock <= 0}>
                                    {p.name} — {formatNumber(p.quantityInStock)} in stock
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                        {errors.items?.[i]?.productId && (
                          <p className="mt-1 text-xs font-medium text-destructive">{errors.items[i]?.productId?.message}</p>
                        )}
                      </div>
                      <div className="col-span-2">
                        <Input type="number" min="1" step="1" placeholder="Qty" {...register(`items.${i}.quantity`)} />
                      </div>
                      <div className="col-span-3">
                        <Input type="number" min="0" step="0.01" placeholder="Unit price" {...register(`items.${i}.sellingPrice`)} />
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => fields.length > 1 && remove(i)} disabled={fields.length <= 1} aria-label="Remove item">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {over && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600">
                        <AlertTriangle className="h-3 w-3" /> Only {formatNumber(available)} in stock
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {errors.items?.message && <p className="text-xs font-medium text-destructive">{errors.items.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea id="notes" placeholder="Anything to remember about this sale…" {...register("notes")} />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3">
            <span className="text-sm text-muted-foreground">Total revenue</span>
            <span className="text-lg font-bold">{formatMoney(revenue)}</span>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Record sale
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
