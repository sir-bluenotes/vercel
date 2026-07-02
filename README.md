# StockFlow

Simple inventory management for household product businesses. Built with
Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Prisma and
PostgreSQL. Deploys to Vercel with no changes.

## Key idea: FIFO cost layers

Supplier prices change over time. StockFlow **never overwrites** an old cost.
Every purchase creates an immutable **cost layer** (quantity + unit cost).
Sales consume layers oldest-first (FIFO), so historical profit stays correct
even after a price increase. See `prisma/schema.prisma` and `src/lib/fifo.ts`.

## Getting started

1. **Create a Postgres database** (Neon or Supabase — both free).

2. **Configure environment**

   ```bash
   cp .env.example .env
   # paste your DATABASE_URL and DIRECT_URL, then set AUTH_SECRET
   ```

3. **Install, migrate, seed, run**

   ```bash
   npm install
   npx prisma migrate dev --name init
   npm run db:seed
   npm run dev
   ```

4. Open http://localhost:3000 and log in:

   - **Email:** `owner@stockflow.app`
   - **Password:** `password123`

## Deploying to Vercel

1. Push to GitHub and import the repo in Vercel.
2. Add `DATABASE_URL`, `DIRECT_URL` and `AUTH_SECRET` as environment variables.
3. Deploy. `postinstall` runs `prisma generate`; the build runs it again.
   Run `npx prisma migrate deploy` against your production DB once.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | `prisma generate` + production build |
| `npm run db:migrate` | Create/apply a dev migration |
| `npm run db:seed` | Load realistic sample data |
| `npm run db:studio` | Open Prisma Studio |

## Build progress — all phases complete ✅

- [x] **Phase 1** — Project scaffold, Prisma schema (all models + FIFO), seed, landing page
- [x] **Phase 2** — Authentication (JWT cookie) + dashboard
- [x] **Phase 3** — Catalogue (CRUD, editable/custom categories) + suppliers
- [x] **Phase 4** — Purchases with immutable FIFO cost layers
- [x] **Phase 5** — Sales + automatic inventory deduction + sale reversal
- [x] **Phase 6** — Inventory + stock-take reconciliation
- [x] **Phase 7** — Profit & Loss, reports (CSV/Excel), global search, low-stock notifications

## Pages

`/` landing · `/login` · `/dashboard` · `/products` · `/suppliers` · `/purchases` ·
`/sales` · `/inventory` · `/stock-take` · `/profit-loss` · `/reports` · `/search`
