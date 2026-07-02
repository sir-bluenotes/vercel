import Link from "next/link";
import {
  Boxes,
  History,
  ShoppingCart,
  TrendingUp,
  Bell,
  ArrowRight,
  Package,
  BarChart3,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Boxes,
    title: "Inventory Tracking",
    desc: "Live stock counts that update automatically with every purchase and sale. Never guess what's on the shelf.",
  },
  {
    icon: History,
    title: "Supplier Price History",
    desc: "Every cost change is kept as a layer. Raising a supplier price never rewrites the profit on stock you already bought.",
  },
  {
    icon: ShoppingCart,
    title: "Sales Recording",
    desc: "Log a sale in seconds. Inventory decreases and cost of goods sold is calculated for you, instantly.",
  },
  {
    icon: TrendingUp,
    title: "Profit Tracking",
    desc: "True FIFO margins per product, category and month — not rough estimates. Know exactly what you're making.",
  },
  {
    icon: Bell,
    title: "Stock Alerts",
    desc: "Get flagged the moment a product drops below its minimum level so you can reorder before you run out.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Package className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">StockFlow</span>
          </div>
          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#how" className="hover:text-slate-900">How it works</a>
          </nav>
          <Button asChild>
            <Link href="/login">Get Started</Link>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(37,99,235,0.10),transparent)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Built for household product businesses
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Inventory that keeps your{" "}
              <span className="text-blue-600">profit honest.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              StockFlow tracks stock, supplier prices and sales in one place — and
              uses proper FIFO costing so your margins stay accurate even when
              supplier prices change. Simple inventory management for household
              product businesses.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild size="lg" className="text-base">
                <Link href="/login">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <a href="#features" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                See what's inside →
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              {["FIFO cost accuracy", "Automatic stock updates", "Real profit & loss"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Dashboard preview illustration */}
          <DashboardPreview />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to run the numbers
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Purpose-built for small product businesses — no spreadsheets, no
              guesswork, no destroyed history.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works / CTA */}
      <section id="how" className="py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready in three steps
          </h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {[
              { n: "1", t: "Add your catalogue", d: "Products, categories and suppliers." },
              { n: "2", t: "Record purchases", d: "Each restock creates a FIFO cost layer." },
              { n: "3", t: "Sell & track profit", d: "Stock and margins update automatically." },
            ].map((s) => (
              <div key={s.n} className="rounded-2xl border border-slate-100 p-7">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                  {s.n}
                </div>
                <h3 className="mt-4 font-semibold">{s.t}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-14">
            <Button asChild size="lg" className="text-base">
              <Link href="/login">
                Get Started free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Package className="h-4 w-4" />
            </div>
            <span className="font-semibold">StockFlow</span>
          </div>
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} StockFlow. Simple inventory management for
            household product businesses.
          </p>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-blue-100 to-transparent blur-2xl" />
      <div className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-blue-600" /> Dashboard
          </div>
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Revenue", value: "KES 482K" },
            { label: "Profit", value: "KES 137K" },
            { label: "In stock", value: "3,240" },
          ].map((c) => (
            <div key={c.label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">{c.label}</div>
              <div className="mt-1 text-sm font-bold">{c.value}</div>
            </div>
          ))}
        </div>

        {/* Fake bar chart */}
        <div className="mt-4 rounded-xl border border-slate-100 p-4">
          <div className="mb-3 text-[11px] font-medium text-slate-500">Monthly profit</div>
          <div className="flex h-28 items-end gap-2">
            {[45, 62, 38, 70, 55, 82, 60, 90].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-gradient-to-t from-blue-600 to-blue-400"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        {/* Fake rows */}
        <div className="mt-4 space-y-2">
          {[
            { n: "Dish Soap 750ml", q: "Low stock", warn: true },
            { n: "Storage Box 20L", q: "In stock", warn: false },
          ].map((r) => (
            <div key={r.n} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
              <span className="font-medium text-slate-700">{r.n}</span>
              <span className={r.warn ? "font-semibold text-amber-600" : "text-emerald-600"}>{r.q}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
