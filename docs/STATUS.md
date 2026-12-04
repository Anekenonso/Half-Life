# Half-Life Project Status

Last updated: 2026-12-03

## Current Phase
**Phase 3: Wallet Survival Check & Polish** — COMPLETE. `npm run verify` (`tsc --noEmit`, `eslint`, `vitest`, `next build`) passes.

## Done
- **Phase 0:** Spikes S0–S7 (`GO-A`), Next.js 16.5.0 scaffold, collector (`scripts/collect.ts`, `.github/workflows/collect.yml`), seed snapshot (`data/registry.seed.json`, 60 tokens).
- **Phase 1:**
  - `src/lib/survival.ts`: Kaplan-Meier, Greenwood 95% CI, median survival, 30-at-risk truncation, window stats, conditional 24h odds, early-signal tercile finding.
  - Unit tests: 8 files, 19 tests passing (`survival.km.test.ts` reproduces Test Vector 1, `survival.truncate.test.ts`, `survival.conditional.test.ts`, `survival.terciles.test.ts`, `alive.preset.test.ts`, `alive.strikes.test.ts`, `registry.entry.test.ts`, `coingecko.parse.test.ts`).
  - API routes: `GET /api/stats`, `GET /api/stats/compare` (zod-validated, server-side only).
  - UI: Dashboard (`/`), Methodology (`/methodology` with all 8 limits), `SiteHeader`, `AttributionFooter` ("Data by CoinGecko API"), `SurvivalChart` (Recharts `stepAfter` + 95% CI band + accessible table toggle), `DashboardClient` (launchpad selector, window chips, Strict/Default/Loose toggle).
- **Phase 2:**
  - `src/lib/stats.ts` + `src/tests/stats.phase2.test.ts` (9 files, 22 tests): `computeSurvivors`, `computeTokenDetail`, and `computeCompare`.
  - API routes: `GET /api/survivors` (launchpad, preset, sort, pagination) and `GET /api/token/[mint]` (birth vs latest metrics, 2-strike breakdown, conditional 24h odds).
  - UI: `LaunchpadTable` (filterable comparison + OG card links), `SurvivorsTable` (sortable by reserve, 24h volume, age), `TokenDrawer` (accessible slide-over detail view), wired into `DashboardClient` and `src/app/page.tsx`.
  - Shareable OG cards: `/share/[lp]/[window]` with `generateMetadata` and `opengraph-image.tsx` (1200×630 PNG via `next/og`).
- **Phase 3:**
  - `src/lib/wallet.ts` + `src/tests/wallet.check.test.ts` (10 files, 24 tests): `isValidSolanaAddress`, `fetchWalletTokenHoldings` (SPL + Token-2022 via `SOLANA_RPC_URL`), and `evaluateWalletHoldings` (cohort classification, CoinGecko fallback for untracked mints, conditional 24h survival odds).
  - API route: `POST /api/wallet-check` (Zod-validated address & preset, server-side RPC + optional `tokens/multi` enrichment).
  - UI: `WalletProvider` (Solana Wallet Standard adapter, read-only), `WalletClient` (paste address, connect wallet, demo wallet button, Strict/Default/Loose toggle, summary cards, holdings table with `TokenDrawer` integration), wired into `/wallet`.

## Pending Ken Action
1. Push `master` from your terminal (`git push -u origin master`) and trigger the **collect** GitHub Action once by hand to create the `data` branch.
