# Competitor Notes (Spike S7)

Checked: `github.com/atomiquest/shed` (live: `https://shedgecko.vercel.app`) via GitHub API README (`docs/samples/competitor-shed-readme.md`).

## What SHED shows
- Visual gecko playback animation of launches followed from birth (and 6-day backfill) across 5 launchpads (`pump-fun`, `meteora-dbc`, `letsbonk-fun`, `stonkfun`, `raydium-launchlab`).
- Discrete 1-day, 7-day, and 30-day survival rates with 95% binomial ranges (using a 4-hour candle volume >= $5,000 + pool liquidity >= $5,000 rule, plus a "liquidity unknown" fallback for Meteora DBC/DAMM v2 where CoinGecko reports ~$0 liquidity).
- A 30-day retrospective October sample pulled from Solana RPC to avoid megafilter's ~7-day dead-pool drop-off.
- Individual token card with 4-hour volume chart, drop-off reason, and CoinGecko `/info` security fields.
- Wallet check with rent-reclaim SOL calculation and comparison against SHED's followed launches.
- Shareable 1200x630 PNG cards for tokens, wallets, and the overall gecko.

## What SHED does NOT show (Half-Life differentiators)
1. **Kaplan-Meier survival curves with Greenwood 95% confidence bands** — SHED only reports discrete 1d/7d/30d percentages and a small sparkline, not full continuous-time KM curves with censoring and at-risk truncation.
2. **Published sensitivity presets (Strict / Default / Loose) toggled live** — SHED uses a single hardcoded $5k/$5k rule; Half-Life lets users toggle Strict ($5k/$1k), Default ($1k/$100), and Loose ($100/$10) live to see how the definition changes survival.
3. **Two-strike hourly absorption rule** — Half-Life tracks hourly token-level checks with a 2-consecutive-strike death rule rather than 4-hour candle sums.
4. **Early-signal stratification** — "Does first-hour traction predict survival?" Three KM curves by first-hour activity tercile with a formal non-overlapping 95% CI test at 24h.
5. **Conditional survival odds in the Wallet Check** — $P(\text{alive at } a+24\text{h} \mid \text{alive at } a)$ per held token.
6. **Dedicated `/methodology` page and `/share/[lp]/[window]` OG routes** in a Next.js App Router dashboard.

## Important API behavior notes from SHED's observations (to verify in S3/S4/S5)
- SHED observed CoinGecko's `megafilter` dropping dead pools after ~7 days (this is exactly what Spike S3 tests for GO-A vs GO-B).
- SHED observed `meteora-dbc` and `meteora-damm-v2` reporting ~$0 reserve in CoinGecko even while trading. We must verify this in S2/S4/S5 and flag to Ken if preset rules or launchpad handling need adjustment.
