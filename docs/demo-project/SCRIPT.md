# Demo video script (Half-Life, ≤3:00)

Source: Build-plan/07-UI-DEMO-README.md §7.4, adapted to the live app.

| Time | On screen (walkthrough) | Narration |
|---|---|---|
| 0:00–0:15 | Live URL → dashboard headline stat. | "Everyone says most launchpad tokens die. How long do they actually live? I followed {n} Solana launches from birth to find out. After {window}, {pct}% were still alive (95% interval {lo} to {hi})." |
| 0:15–0:45 | Survival curve + shaded 95% band; "show as table". | "This is a survival curve; the shaded band is the 95% confidence interval. Tokens still alive are censored, not survivors, so the numbers are not inflated." |
| 0:45–1:20 | /methodology → Strict/Default/Loose toggle; headline moves {x}%→{y}%; two-strike rule. | "Death is judged per token, not per pool, so a graduate is not counted dead. A token dies after two consecutive dead checks. Switch the definition and the honest answer is a range." |
| 1:20–1:50 | Early-signal panel → honestly shows "No clear difference yet (cohort still maturing)". | "Does first-hour traction predict survival? Right now: no clear difference yet (cohort still maturing). Never claim an unsupported difference." |
| 1:50–2:35 | /wallet → paste Demo Wallet (no signing) → results table (alive/dead, 24h survival odds per age) → open one token drawer (CoinGecko security signals). | "Paste any Solana address. Read-only, no signing. It finds the launchpad tokens held, shows which are alive, and the odds each is still alive in 24 hours given its age." |
| 2:35–2:50 | Copy share link → show social card; scroll to footer "Data by CoinGecko API". | "Every view has a shareable card. Data by CoinGecko API: megafilter for sampling, token data for tracking, token info for security. Solana RPC for holdings." |
| 2:50–3:00 | README repo URL; end on live URL. | "Live now, open source, runs from the README. Next: full history and exports." |

Fill every {} from the live product; no invented numbers. Last captured: n=525, S(24h)=44.6% (95% CI 40.1–49.1%); early-signal rule not met. Recording: 1080p, zoom 110–125%, hide tabs/bookmarks, no music over speech, one take per segment then cut. Captions: docs/img/demo.srt.