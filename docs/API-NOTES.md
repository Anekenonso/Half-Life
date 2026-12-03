# CoinGecko API Notes (Spike S1)

Verified against official CoinGecko documentation (`https://docs.coingecko.com/llms.txt` and endpoint `.md` specs saved in `docs/samples/`).

Base URL: `https://pro-api.coingecko.com/api/v3`  
Auth header: `x-cg-pro-api-key: $COINGECKO_API_KEY` (VERIFY in S0 with live key).

## 1. API Usage (S0)
- **Path:** `GET /key`
- **Plan requirement:** Basic Plan and Above.
- **Response fields:** `plan`, `rate_limit_request_per_minute`, `monthly_call_credit`, `current_total_monthly_calls`, `current_remaining_monthly_calls`, `api_key_rate_limit_request_per_minute`, `api_key_monthly_call_credit`, `api_key_current_total_monthly_calls`.

## 2. Megafilter for Pools (`docs/samples/pools-megafilter.md`)
- **Path:** `GET /onchain/pools/megafilter`
- **Plan requirement:** Analyst Plan and Above.
- **Page size:** Up to 20 pools per page.
- **Key query parameters:**
  - `networks` (string): comma-separated network IDs (use `solana`). Note: `dexes` can only be used when a single `networks` is specified.
  - `dexes` (string): comma-separated DEX IDs (from `/onchain/networks/{network}/dexes`).
  - `include` (string): `base_token`, `quote_token`, `dex`, `network`.
  - `page` (integer, default `1`): page through results. (Max page depth to be verified in S2.)
  - `sort` (string, default `h6_trending`): allowed values include `pool_created_at_desc`, `reserve_in_usd_asc`, `reserve_in_usd_desc`, `h24_volume_usd_desc`, `h24_volume_usd_asc`, `h24_tx_count_desc`, `h24_tx_count_asc`, `fdv_usd_asc`, `fdv_usd_desc`, `price_asc`, `price_desc`, `m5_trending`, `h1_trending`, `h6_trending`, `h24_trending`, and price-change percentage sorts.
  - `pool_created_hour_min` (number): minimum pool age in hours.
  - `pool_created_hour_max` (number): maximum pool age in hours.
  - `fdv_usd_min`, `fdv_usd_max` (number)
  - `reserve_in_usd_min`, `reserve_in_usd_max` (number)
  - `h24_volume_usd_min`, `h24_volume_usd_max` (number)
  - `tx_count_min`, `tx_count_max` (integer), `tx_count_duration` (`5m`, `1h`, `6h`, `24h`, default `24h`)
  - `buys_min`, `buys_max` (integer), `buys_duration` (`5m`, `1h`, `6h`, `24h`, default `24h`)
  - `sells_min`, `sells_max` (integer), `sells_duration` (`5m`, `1h`, `6h`, `24h`, default `24h`)
  - `checks` (string): `no_honeypot` (not supported for Solana), `good_gt_score`, `on_coingecko`, `has_social`.

## 3. DEXs List by Network (`docs/samples/dexes-list.md`)
- **Path:** `GET /onchain/networks/{network}/dexes`
- **Query params:** `page` (integer, default `1`).
- **Response:** `data[]` with `id` (DEX identifier), `type` (`"dex"`), `attributes.name`.
- **S1.3 Status:** Pending live `COINGECKO_API_KEY` to call `GET /onchain/networks/solana/dexes` and record exact launchpad DEX IDs.

## 4. Fallback Fresh-Launch Endpoints
- **New Pools by Network** (`docs/samples/latest-pools-network.md`): `GET /onchain/networks/{network}/new_pools`
  - Includes pools created within the past 48 hours; up to 20 pools per page; `include` (`base_token`, `quote_token`, `dex`), `page` (beyond 10 pages requires Analyst+), `include_gt_community_data` (boolean).
- **Top Pools by DEX** (`docs/samples/top-pools-dex.md`): `GET /onchain/networks/{network}/dexes/{dex}/pools`
  - Up to 20 pools per page; `include` (`base_token`, `quote_token`, `dex`), `page` (beyond 10 pages requires Analyst+).

## 5. Token Info by Token Address (`docs/samples/token-info-contract-address.md`)
- **Path:** `GET /onchain/networks/{network}/tokens/{address}/info`
- **Response attributes for Token Drawer & Security:**
  - `gt_score` (number), `gt_score_details` (`pool`, `transaction`, `creation`, `info`, `holders`), `gt_verified` (boolean)
  - `holders`: `{ count, distribution_percentage: { top_10, 11_20, 21_40, rest }, last_updated }` (Beta)
  - `mint_authority` (`'no'` or `'yes'`/address), `freeze_authority`, `is_honeypot`, `is_nsfw`
  - `developer_address`, `developer_holding_percentage`
  - `launchpad_details`: `{ graduation_percentage, completed, completed_at, migrated_destination_pool_address }` (present on bonding-curve tokens)
  - `coingecko_coin_id`, `image_url`, `websites`, `twitter_handle`, `telegram_handle`, `discord_url`

## 6. Attribution Guide (`https://brand.coingecko.com/resources/attribution-guide`)
- Required on every screen displaying CoinGecko data, linked to `https://www.coingecko.com` or `https://www.coingecko.com/en/api`.
- Approved text options include `"Data by CoinGecko API"` / `"Powered by CoinGecko API"` / `"Data provided by CoinGecko"`.
