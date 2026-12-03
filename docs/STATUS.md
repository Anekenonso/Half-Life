# Half-Life Project Status

Last updated: 2026-12-03

## Current Phase
**Phase 1: Survival core and dashboard** — COMPLETE. `npm run verify` (`tsc --noEmit`, `eslint`, `vitest`, `next build`) passes.

## Done
- **Phase 0:** Spikes S0–S7 (`GO-A`), Next.js 16.5.0 scaffold, collector (`scripts/collect.ts`, `.github/workflows/collect.yml`), seed snapshot (`data/registry.seed.json`, 60 tokens).
- **Phase 1:**
  - `src/lib/survival.ts`: Kaplan-Meier, Greenwood 95% CI, median survival, 30-at-risk truncation, window stats, conditional 24h odds, early-signal tercile finding.
  - Unit tests: 8 files, 19 tests passing (`survival.km.test.ts` reproduces Test Vector 1, `survival.truncate.test.ts`, `survival.conditional.test.ts`, `survival.terciles.test.ts`, `alive.preset.test.ts`, `alive.strikes.test.ts`, `registry.entry.test.ts`, `coingecko.parse.test.ts`).
  - API routes: `GET /api/stats`, `GET /api/stats/compare` (zod-validated, server-side only).
  - UI: Dashboard (`/`), Methodology (`/methodology` with all 8 limits), `SiteHeader`, `AttributionFooter` ("Data by CoinGecko API"), `SurvivalChart` (Recharts `stepAfter` + 95% CI band + accessible table toggle), `DashboardClient` (launchpad selector, window chips, Strict/Default/Loose toggle).

## Pending Ken Action
1. Push `master` from your terminal (`git push -u origin master`) and trigger the **collect** GitHub Action once by hand to create the `data` branch.

## Next (Phase 2: Survivors, drawer, comparison, share cards)
- `GET /api/survivors`, `GET /api/token/[mint]`, `LaunchpadTable`, `SurvivorsTable`, `TokenDrawer`, and `/share/[lp]/[window]` with `opengraph-image.tsx`.
