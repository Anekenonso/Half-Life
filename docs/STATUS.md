# Half-Life Project Status

Last updated: 2026-12-10

## Update 2026-12-10
- `.env` now sets `DATA_SOURCE=remote` with `REGISTRY_REMOTE_URL` pointing at the `data` branch registry; the app loads it (source: remote, 7,694 tokens, 159 runs) instead of the stale seed (1,805 tokens, 35 runs).
- Doc mismatch fixed: Build-plan now says `POST /api/wallet-check` (and the route file `src/app/api/wallet-check/route.ts`), matching the implementation.

## Current Phase
**Phase 4: Hardening & Documentation (complete; ready for Phase 5 Demo & Submission)** — Live cohort has matured past 24h (`1,805` tokens across `35` hourly runs), all live features verified via Chrome DevTools, seed snapshot & screenshots updated, and `DashboardClient` async race fixed.

## Done
- **Phase 0:** Spikes S0–S7 (`GO-A`), Next.js 16.5.0 scaffold, collector (`scripts/collect.ts`, `.github/workflows/collect.yml`), hourly collector running on `data` branch (`35` runs, `1,805` tokens as of `2026-12-05T18:00:51Z`).
- **Phase 1:**
  - `src/lib/survival.ts`: Kaplan-Meier, Greenwood 95% CI, median survival, 30-at-risk truncation, window stats, conditional 24h odds, early-signal tercile finding.
  - Unit tests: 10 files, 25 tests passing (`npm run verify` green).
  - API routes: `GET /api/stats`, `GET /api/stats/compare`.
  - UI: Landing (`/`), Dashboard (`/dashboard`), Methodology (`/methodology` with all 8 limits), `SiteHeader`, `AttributionFooter` ("Data by CoinGecko API"), `SurvivalChart`, `DashboardClient`.
- **Phase 2:**
  - `src/lib/stats.ts`, `GET /api/survivors`, `GET /api/token/[mint]`, `LaunchpadTable`, `SurvivorsTable`, `TokenDrawer`, shareable OG cards (`/share/[lp]/[window]` + 1200×630 PNG `opengraph-image`).
- **Phase 3:**
  - `src/lib/wallet.ts`, `POST /api/wallet-check`, `WalletProvider`, `WalletClient` (`/wallet`).
  - `GET /api/stats/early-signal` and `EarlySignalPanel` wired into `DashboardClient` and `/`. Live finding active (`1.5x` 24h survival ratio for high vs low first-hour activity terciles).
- **Phase 4:**
  - **Bugfix (`DashboardClient.tsx`):** Added `AbortController` and request-ID guard so `Strict`/`Default`/`Loose` preset & launchpad changes commit state atomically with matching API responses.
  - **Seed snapshot refreshed:** `data/registry.seed.json` updated from live `data` branch (`runs = 35`, `1,805` tokens).
  - **Screenshots & README:** Captured `docs/img/dashboard.png`, `docs/img/early.png`, and `docs/img/wallet.png`; enabled screenshots in `README.md`.
  - **Live QA & Lighthouse (2026-12-05):**
    - All pages (`/`, `/dashboard`, `/wallet`, `/methodology`, `/share/all/24h`), API routes, OG images, wallet check, token drawer, chart table fallbacks, and `375x812` mobile layouts verified with zero horizontal overflow.
    - Lighthouse (`/`): Accessibility `100`, Best Practices `96`, SEO `100`.
    - Lighthouse (`/dashboard`): Accessibility `100`, Best Practices `73`, SEO `100`.
  - **Secrets & Accessibility:** 0 `NEXT_PUBLIC_` secret env names, 0 `CG-` key matches in `git log -p` or `.next/static`, `prefers-reduced-motion` and table-view fallbacks in place.

## Remaining (Phase 5: Demo & Submission)
1. **Deploy `DashboardClient.tsx` fix + refreshed `registry.seed.json` + `docs/img/`** to `master` so production serves the preset race fix.
2. **Record ≤ 3:00 demo video** using live numbers, upload publicly to YouTube, and add the URL to `README.md`.
3. **Final submission:** Refresh `data/registry.seed.json` one last time if desired, verify all links from a logged-out browser, and submit on Superteam Earn before 15 Dec 23:59 UTC (target 14 Dec evening WAT).
