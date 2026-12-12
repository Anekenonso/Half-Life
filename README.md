# Half-Life

Survival analytics for Solana launchpad tokens.

- **Track:** Analytics, Data & Media — Long Tail (CoinGecko API x Superteam)
- **Built:** from 3 Dec 2026, during the hackathon window (1–15 Dec 2026)
- **Live:** https://halflife-protocol.vercel.app/ | 

![Live app walkthrough: landing, dashboard, preset switch, wallet demo, methodology](https://raw.githubusercontent.com/Anekenonso/Half-Life/ee8efcc33e0b5c82a8022f83ac854b7140c354da/docs/img/walkthrough.gif)

## Product tour

### 1. Followed-From-Birth Survival Dashboard

![Half-Life Survival Dashboard showing Kaplan-Meier curve, confidence bands, and preset controls](https://raw.githubusercontent.com/Anekenonso/Half-Life/ee8efcc33e0b5c82a8022f83ac854b7140c354da/docs/img/dashboard.png)

Most token analytics only show survivors. Half-Life samples the newest fresh launches hourly (15 per launchpad) within 60 minutes of birth, with no liquidity filters, tracks death at the token level across bonding-curve graduation, and plots Kaplan-Meier survival curves with 95% confidence bands across **Strict**, **Default**, and **Loose** alive definitions.

### 2. Early-Signal Tercile Analysis

![Half-Life Early-Signal Panel comparing 24h survival by early-activity terciles](https://raw.githubusercontent.com/Anekenonso/Half-Life/ee8efcc33e0b5c82a8022f83ac854b7140c354da/docs/img/early.png)

Does early traction actually predict survival? Half-Life splits the followed cohort into Low, Mid, and High terciles by transactions observed by first sight (within 60 minutes of birth) and surfaces a headline ratio only when the result is monotonic, the 95% confidence bands separate, and at least 30 tokens are at risk.

### 3. Read-Only Wallet Survival Check

![Half-Life Wallet Survival Check showing held launchpad tokens and 24h conditional odds](https://raw.githubusercontent.com/Anekenonso/Half-Life/ee8efcc33e0b5c82a8022f83ac854b7140c354da/docs/img/wallet.png)

Connect a wallet, paste any public Solana address, or try the demo wallet—completely read-only with no signing required. Half-Life inspects SPL Token and Token-2022 holdings, flags alive vs. dead launchpad tokens, and computes conditional 24-hour survival odds $P(\text{alive at } a + 24\text{h} \mid \text{alive at } a)$ for each token's age.

## What it answers

How long do Solana launchpad tokens actually live, which launchpads produce longer-lived tokens, does first-hour activity predict survival, and are the tokens in your wallet beating the odds.

## Run it (about 3 minutes, no API key needed for the dashboard)

```bash
# Requires Node.js 22+
npm ci
cp .env.example .env.local   # optional: add keys for live token drawer and wallet check
npm run dev                  # http://localhost:3000 (reads data/registry.seed.json)
```

## How CoinGecko API is used

- **Megafilter** (`/onchain/pools/megafilter`): samples fresh launchpad pools each hour with no liquidity, volume, or transaction filters to avoid survivor bias.
- **Tokens by address** (`/onchain/networks/solana/tokens/multi`, batches of 50 with `include_inactive_source=true` and `include=top_pools`): re-checks every followed token's reserve and 24h volume across bonding curves and post-graduation AMMs.
- **Pools by address** (`/onchain/networks/solana/pools/multi`): tracks graduation status from `launchpad_details`.
- **Token Info** (`/onchain/networks/solana/tokens/{address}/info`): surfaces security signals in the token detail drawer.

Every statistic on the site comes from this data. Data by [CoinGecko API](https://www.coingecko.com/en/api).

## How Solana is used

- **Live on-chain holdings:** Reads SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) and Token-2022 (`TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb`) accounts from Solana RPC (`getParsedTokenAccountsByOwner`).
- **Wallet connection:** Connects wallets via `@solana/wallet-adapter-react` (read-only; never requests a signature or transaction) and also supports pasting any public base58 address or trying the demo wallet.
- **Mint-to-cohort mapping:** Maps held mints to launchpad survival cohorts and computes conditional 24-hour survival odds $P(\text{alive at } a + 24\text{h} \mid \text{alive at } a)$.

## Method (short)

Kaplan-Meier survival estimation with right-censoring and 95% Greenwood confidence intervals; token-level death (following graduates across pools); two-strike hourly confirmation rule; and three published alive definitions (**Strict**, **Default**, **Loose**). Curves and headline stats are truncated/hidden whenever fewer than 30 tokens remain at risk. Full details are at `/methodology` and in [METHODOLOGY](https://halflife-protocol.vercel.app/methodology).

## Data pipeline

Hourly GitHub Action ([`.github/workflows/collect.yml`](.github/workflows/collect.yml)) runs [`scripts/collect.ts`](scripts/collect.ts) and publishes `registry.json` to the `data` branch. The Next.js app reads `REGISTRY_REMOTE_URL` in production (`DATA_SOURCE=remote`) with automatic fallback to `data/registry.seed.json`.

## Limits

1. Launches before the collector started are not in the followed cohort.
2. Sampling takes the newest launches at each pass, not every launch (15 launches per hour per launchpad), so it is a newest-first sample, not a census.
3. Time resolution is about one hour.
4. "Alive" is a liquidity and volume rule, not a judgment of project quality.
5. Wash trading can make a dead token look alive. Alive does not mean safe.
6. The registry updates hourly, so numbers can lag by up to an hour.
7. Data comes from CoinGecko onchain (GeckoTerminal) coverage and may miss pools it does not index.
8. Early-signal activity is measured at first sight within 60 minutes of birth, not over a completed first hour; median first-sight age is shown per tercile.
9. Expect a survival cliff just after 24h as launch volume ages out of the rolling 24h-volume window; graduation meanings also differ by launchpad.
10. Not financial advice.

## Tests

```bash
npm run test     # Vitest: Kaplan-Meier hand-checked vectors, alive presets, two-strike logic, entry rules, parsers, wallet checks
npm run verify   # tsc --noEmit, eslint, vitest run, next build
```

## Roadmap (planned, not built)

Full-history windows, CSV/JSON exports, alerting, and saved views.

## License

MIT — see [LICENSE](LICENSE).
