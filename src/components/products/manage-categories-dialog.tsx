"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createCategory, renameCategory, deleteCategory } from "@/lib/actions/categories";
import type { CategoryRow } from "@/lib/queries/catalogue";

export function ManageCategoriesDialog({
  open,
  onOpenChange,
  categories,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryRow[];
}) {
  const router = useRouter();
  const [newName, setNewName] = React.useState("");
  const [names, setNames] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    setNames(Object.fromEntries(categories.map((c) => [c.id, c.name])));
  }, [categories, open]);

  async function add() {
    if (!newName.trim()) return;
    setBusy(true);
    const res = await createCategory({ name: newName });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message ?? "Added");
      setNewName("");
      router.refresh();
    } else toast.error(res.error);
  }

  async function rename(id: string) {
    setBusy(true);
    const res = await renameCategory(id, { name: names[id] ?? "" });
    setBusy(false);
    if (res.ok) {
      toast.success(res.message ?? "Renamed");
      router.refresh();
    } else toast.error(res.error);
  }

  async function remove(id: string) {
    if (!confirm("Delete this category?")) return;
    setBusy(true);
    const res = await deleteCategory(id);
    setBusy(false);
    if (res.ok) {
      toast.success(res.message ?? "Deleted");
      router.refresh();
    } else toast.error(res.error);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage categories</DialogTitle>
          <DialogDescription>Add, rename or remove product categories.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <Input
            placeholder="New category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          />
          <Button onClick={add} disabled={busy || !newName.trim()}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
          {categories.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No categories yet.</p>
          )}
          {categories.map((c) => {
            const changed = (names[c.id] ?? "") !== c.name;
            return (
              <div key={c.id} className="flex items-center gap-2">
                <Input
                  value={names[c.id] ?? ""}
                  onChange={(e) => setNames((n) => ({ ...n, [c.id]: e.target.value }))}
                />
                <Badge variant="secondary" className="shrink-0">{c.productCount}</Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={!changed || busy}
                  onClick={() => rename(c.id)}
                  aria-label="Save name"
                >
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive"
                  disabled={busy}
                  onClick={() => remove(c.id)}
                  aria-label="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
