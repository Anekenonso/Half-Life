# Half-Life Project Status

Last updated: 2026-12-03

## Current Phase
**Phase 0: Foundations and spikes (Day 0)** — Spikes S0–S7 COMPLETE (`GO-A`), collector built & verified locally (60 tokens sampled in 7 API calls), unit tests green (13/13). Ready to push to GitHub and trigger the hourly Actions workflow, then move to Phase 1 (`survival.ts` + dashboard).

## Done
- **S0–S7 Complete:** All live spikes run and recorded in `docs/SPIKE-RESULTS.md` with raw JSON evidence in `docs/samples/`. Decision: **GO-A**.
- **Credit budget:** ~20–65 calls/hour (~14k–47k/month) vs 500,000 monthly allowance (<10%).
- **App scaffolded:** Next.js 16.5.0 + TypeScript + Tailwind + Vitest + Zod.
- **Collector live-tested:** `src/lib/config.ts`, `src/lib/coingecko.ts` (with S4 `top_pools` fallback for graduated tokens), `src/lib/alive.ts`, `src/lib/registry.ts`, `scripts/collect.ts`, `.github/workflows/collect.yml`, `vercel.json`.
- **Unit tests:** 4 test files, 13 tests passing (`alive.preset.test.ts`, `alive.strikes.test.ts`, `registry.entry.test.ts`, `coingecko.parse.test.ts`).
- **Seed snapshot:** Initial `data/registry.seed.json` created (60 tokens).

## Pending Ken Action / Approval
1. Review `docs/SPIKE-RESULTS.md` (decision `GO-A`, presets unchanged).
2. Approve `DEMO_WALLET` candidate `7CdsA7LRfTZ7SdUezifZBgei1Vv2yR8KTcZqMdi2rEYW` (or provide another public wallet).
3. On GitHub (`Anekenonso/Half-Life`), add:
   - Repository Secret: `COINGECKO_API_KEY`
   - Repository Variables: `COINGECKO_API_BASE` (`https://pro-api.coingecko.com/api/v3`) and `LAUNCHPAD_DEX_IDS` (`pump-fun,meteora-dbc,letsbonk-fun,raydium-launchlab,stonkfun`).
4. Push `main` and trigger `.github/workflows/collect.yml` once by hand so the `data` branch starts collecting hourly!

## Next (Phase 1: Survival core and dashboard)
- Write `src/lib/survival.ts` (KM, Greenwood, median, terciles, conditional odds) + unit tests (`survival.km.test.ts`, `survival.truncate.test.ts`, `survival.conditional.test.ts`, `survival.terciles.test.ts`).
- Build `/api/stats`, `/api/stats/compare`, and the Dashboard (`/`) + Methodology (`/methodology`) pages.
