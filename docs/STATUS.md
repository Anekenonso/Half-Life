# Half-Life Project Status

Last updated: 2026-12-04

## Current Phase
**Phase 4: Hardening & Documentation (in progress)** — Early-signal route & panel completed; README drafted; secrets & accessibility checks passed. Waiting on hourly cron runs and 24h cohort maturity.

## Done
- **Phase 0:** Spikes S0–S7 (`GO-A`), Next.js 16.5.0 scaffold, collector (`scripts/collect.ts`, `.github/workflows/collect.yml`), seed snapshot (`data/registry.seed.json`, 60 tokens). Manual `collect` run created the `data` branch (`runs=1`, `tokens=55` at `2026-12-04T01:59:32Z`).
- **Phase 1:**
  - `src/lib/survival.ts`: Kaplan-Meier, Greenwood 95% CI, median survival, 30-at-risk truncation, window stats, conditional 24h odds, early-signal tercile finding.
  - Unit tests: 10 files, 24 tests passing (`npm run verify` green).
  - API routes: `GET /api/stats`, `GET /api/stats/compare`.
  - UI: Dashboard (`/`), Methodology (`/methodology` with all 8 limits), `SiteHeader`, `AttributionFooter` ("Data by CoinGecko API"), `SurvivalChart`, `DashboardClient`.
- **Phase 2:**
  - `src/lib/stats.ts`, `GET /api/survivors`, `GET /api/token/[mint]`, `LaunchpadTable`, `SurvivorsTable`, `TokenDrawer`, shareable OG cards (`/share/[lp]/[window]`).
- **Phase 3:**
  - `src/lib/wallet.ts`, `POST /api/wallet-check`, `WalletProvider`, `WalletClient` (`/wallet`).
  - `GET /api/stats/early-signal` and `EarlySignalPanel` wired into `DashboardClient` and `src/app/page.tsx`.
- **Phase 4 (completed so far):**
  - `README.md` rewritten from submission template (live/video URLs & screenshots pending).
  - Secrets audit: 0 `NEXT_PUBLIC_` secret env names, 0 `CG-` key matches in `git log -p` or `.next/static`.
  - Accessibility & mobile audit: all 5 data tables wrapped in `overflow-x-auto`, `prefers-reduced-motion` in `globals.css`, chart table-view fallbacks on `SurvivalChart` and `EarlySignalPanel`.

## Remaining (waiting on 24h maturity & final ops)
1. **Verify hourly cron:** GitHub Actions `schedule` only fired once (`09:37Z` after `01:58Z` manual run). Use the external `cron-job.org` → `workflow_dispatch` setup in `docs/CRON-SETUP.md` so `collect.yml` runs reliably every hour.
2. **Push latest features (`aaa8c36`):** Token logos (`TokenAvatar` + `img` in collector/API/UI), live security signals & CoinGecko/Solscan links in `TokenDrawer`, and sorting + collapsible "Other tokens" on `/wallet`.
3. **After 24h+ maturity:** Refresh `data/registry.seed.json` from the `data` branch, capture 2–4 screenshots under `docs/img/`, add live Vercel URL + demo video URL to `README.md`, run clean-clone test, and run Lighthouse on `/`.
4. **Phase 5:** Red-team check (13 Dec), record ≤ 3:00 demo video, and submit on Superteam Earn by 14 Dec evening WAT.
