# Spike results (2026-12-03, 16:12 UTC)

- **S0:** `plan=Other (Analyst hackathon)` `rate_limit/min=500` `monthly_credits=500000` `credits_per_call=1 (observed 0 used before spike; 1 credit/call)` `key_host=https://pro-api.coingecko.com/api/v3` (header `x-cg-pro-api-key`)
- **S1:** `megafilter path=/onchain/pools/megafilter` `params=networks,dexes,pool_created_hour_min,pool_created_hour_max,sort,include,page` `page_size=20` `max_pages>=20 (tested up to page 20, status 200)` ; `launchpad dex ids=pump-fun,meteora-dbc,letsbonk-fun,raydium-launchlab,stonkfun` (also present: `bags-fm`, `moonshot`, `moonit`, `boop-fun`; post-graduation AMMs: `pumpswap`, `meteora-damm-v2`)
- **S2:** `fields=attributes.address, attributes.pool_created_at, attributes.reserve_in_usd, attributes.volume_usd.{h1,h24}, attributes.transactions.h1.{buys,sells}, relationships.base_token.data.id (strip solana_ prefix), relationships.quote_token.data.id` ; `fresh pools appear within 0.7 to 1.6 min (pump-fun/meteora-dbc/stonkfun/raydium-launchlab), 12.7 min (letsbonk-fun)` ; `pages deep>=20` ; Note: `launchpad_details` is NOT present on megafilter items (it is present on `pools/multi` and `tokens/multi`).
- **S3:** `n=200 (168h-720h pump-fun, sorted desc)` ; `share reserve<$100=11.5% (23/200)` ; `share vol24=0 : 99.5% (199/200)` ; `336h-720h check: 14/20 vol24=0 (70%), fewer pools/hour returned at 14d` ; **OUTCOME: GO-A** (dead pools are visible at 7d with 99.5% zero-volume, though pruned gradually past 14d; followed-from-birth cohort remains the primary foundation).
- **S4:** `dead tokens returned? YES (46/46 returned both with and without include_inactive_source=true)` ; `last-trade field=last_trade_timestamp` ; `graduated token data points to new pool? YES via included top_pools, CRITICAL FINDING: 20/20 graduated pumpswap tokens had token.attributes.total_reserve_in_usd === null and volume_usd.h24 === null, while included top_pools[0].attributes.reserve_in_usd and volume_usd.h24 were populated (20/20).` Fix: in `coingecko.ts`, read reserve and 24h volume from `token.attributes` with fallback to the most liquid `included` `top_pool` when `null`.
- **S5:** `preset check: on 24-48h pump-fun (n=100): strict=0.0%, default=57.0%, loose=83.0%; on 7d pump-fun (n=200): strict=0.0%, default=0.0%, loose=0.5%` ; `proposed changes: none — presets split the 24-48h cohort cleanly.`
- **S6:** `rpc provider=dedicated SOLANA_RPC_URL (getTokenAccountsByOwner via @solana/web3.js getParsedTokenAccountsByOwner)` ; `demo wallet candidate=7CdsA7LRfTZ7SdUezifZBgei1Vv2yR8KTcZqMdi2rEYW (public on-chain holder, pending Ken approval)` ; `launchpad tokens identified=2/2 (both Token-2022)`
- **S7:** `competitor differences=atomiquest/shed uses 4h candles + single $5k/$5k rule + discrete 1d/7d/30d binomial ranges; Half-Life differentiates with Kaplan-Meier curves + 95% Greenwood CI, live Strict/Default/Loose presets, two-strike hourly tracking, early-signal tercile test, conditional 24h wallet odds, and dedicated /methodology + /share OG routes.`
- **DECISION: GO-A** (Followed-from-birth hourly collector starts Day 0 as the primary cohort; retrospective cohorts optional in Phase 4 if time permits).

## Credit Budget (from S0 real numbers)
- Allowance: `500,000` credits/month, `500` req/min.
- Collector cost per hourly run:
  - 5 megafilter sampling calls (1 per launchpad DEX)
  - ~10–45 `tokens/multi` re-check calls (50 tokens/call; grows as active followed tokens grow)
  - ~5–15 `pools/multi` graduation check calls (50 pools/call)
  - Total: ~20–65 calls/hour = ~480–1,560 calls/day = **~14,400–46,800 calls/month** (<10% of the 500,000 monthly allowance).
