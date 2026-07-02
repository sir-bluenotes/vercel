"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

// Lightweight global search entry point. Submitting routes to /search?q=…
// which renders results across products, suppliers, categories and SKUs.
export function GlobalSearch() {
  const router = useRouter();
  const [value, setValue] = React.useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form onSubmit={submit} className="hidden sm:block">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search products, suppliers…"
          className="h-9 w-44 rounded-md border border-input bg-background pl-8 pr-3 text-sm outline-none transition-[width] focus:w-64 focus-visible:ring-2 focus-visible:ring-ring md:w-56"
        />
      </div>
    </form>
  );
}
