"use client";

import Link from "next/link";
import { Bell, AlertTriangle, PackageX } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/currency";
import type { NotificationsData } from "@/lib/queries/notifications";

export function NotificationsBell({ data }: { data: NotificationsData }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {data.total > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {data.total > 9 ? "9+" : data.total}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {data.total > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              {data.outCount} out · {data.lowCount} low
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {data.total === 0 ? (
          <div className="px-2 py-8 text-center text-sm text-muted-foreground">
            All products are well stocked. 🎉
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {data.items.slice(0, 12).map((item) => (
              <Link
                key={item.id}
                href={`/products?q=${encodeURIComponent(item.sku)}`}
                className="flex items-center gap-3 rounded-sm px-2 py-2 text-sm transition-colors hover:bg-accent"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    item.level === "out"
                      ? "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400"
                      : "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400"
                  }`}
                >
                  {item.level === "out" ? <PackageX className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {item.level === "out" ? "Out of stock — reorder" : `${formatNumber(item.quantityInStock)} left (min ${item.minStockLevel})`}
                  </span>
                </span>
                <Badge variant={item.level === "out" ? "destructive" : "warning"}>{item.quantityInStock}</Badge>
              </Link>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
