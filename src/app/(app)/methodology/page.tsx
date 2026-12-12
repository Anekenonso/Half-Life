import Link from 'next/link';

const SECTIONS = [
  { id: 'cohort', num: '01', label: 'Cohort & Entry' },
  { id: 'presets', num: '02', label: 'Alive Presets' },
  { id: 'strikes', num: '03', label: 'Two-Strike Rule' },
  { id: 'kaplan-meier', num: '04', label: 'Kaplan-Meier' },
  { id: 'early-signal', num: '05', label: 'Early-Signal Terciles' },
  { id: 'conditional-odds', num: '06', label: 'Wallet 24h Odds' },
  { id: 'limits', num: '07', label: 'Limits' },
];

export default function MethodologyPage() {
  return (
    <div className="hl-fade-in mx-auto max-w-5xl">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="font-mono text-xs text-accent">
          Methodology
        </p>
        <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          How Half-Life Measures Token Survival
        </h1>
        <p className="max-w-2xl text-sm text-muted">
          Every figure on Half-Life comes from a newest-first sampled cohort of Solana launchpad tokens followed from near birth without selection on liquidity or outcome.
        </p>
      </header>

      {/* Mobile jump-links */}
      <nav
        aria-label="Methodology sections"
        className="flex flex-wrap gap-1.5 border-b border-border py-3 lg:hidden"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-foreground hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {s.num} {s.label}
          </a>
        ))}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Desktop sticky index */}
        <aside className="hidden lg:block">
          <nav aria-label="Methodology index" className="sticky top-20 space-y-1 border-r border-border pr-4">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-center gap-2.5 rounded px-2 py-1.5 text-xs text-muted transition-colors hover:bg-surface hover:text-foreground"
              >
                <span className="font-mono text-xs text-accent">{s.num}</span>
                <span className="font-medium">{s.label}</span>
              </a>
            ))}
          </nav>
        </aside>

        <article className="max-w-[65ch] space-y-8 text-sm leading-relaxed text-foreground">
          <section id="cohort" className="scroll-mt-20 space-y-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">01</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">Cohort &amp; Entry Rule</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-muted">
              <li>
                <strong className="font-medium text-foreground">Followed from birth:</strong> Every hour, the collector samples up to 15 newest pools per launchpad DEX (<code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">pump-fun</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">meteora-dbc</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">letsbonk-fun</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">raydium-launchlab</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">stonkfun</code>) with zero reserve, volume, or transaction minimums.
              </li>
              <li>
                <strong className="font-medium text-foreground">60-minute entry cap:</strong> Only tokens first seen within 60 minutes of <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">pool_created_at</code> enter the registry. Late entry would bias the cohort toward survivors.
              </li>
              <li>
                <strong className="font-medium text-foreground">Token-level tracking:</strong> Death is judged per token (mint address), not per pool. When a launchpad token graduates to a new AMM pool (such as PumpSwap or Meteora DAMM v2), its original bonding-curve pool empties. Token-level tracking follows the token to its most liquid pool, including the migrated destination pool when CoinGecko reports one, so graduates are not counted dead merely because the launchpad pool drained. Early cohort checks before this destination-pool fix may understate reserve for some graduates, notably on meteora-dbc, so launchpad comparisons carry that caveat. Graduation is recorded as a milestone (<code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">graduatedAt</code>).
              </li>
            </ul>
          </section>

          <section id="presets" className="scroll-mt-20 space-y-3 border-t border-border pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">02</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">&ldquo;Alive&rdquo; Presets</h2>
            </div>
            <p className="text-muted">
              A token is alive at an hourly check only if <strong>both</strong> its USD reserve and 24-hour USD volume meet the selected preset thresholds. Half-Life evaluates all three presets on every check:
            </p>
            <div className="hl-card overflow-x-auto">
              <table className="w-full text-left text-xs">
              <caption className="sr-only">Alive preset thresholds</caption>
                <thead className="border-b border-border bg-background text-xs text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Preset</th>
                    <th className="px-4 py-2.5 font-medium">Minimum Reserve (USD)</th>
                    <th className="px-4 py-2.5 font-medium">Minimum 24h Volume (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-foreground">
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Strict</td>
                    <td className="px-4 py-2.5 font-mono">$5,000</td>
                    <td className="px-4 py-2.5 font-mono">$1,000</td>
                  </tr>
                  <tr className="bg-accent-soft">
                    <td className="px-4 py-2.5 font-medium text-accent-soft-ink">Default</td>
                    <td className="px-4 py-2.5 font-mono">$1,000</td>
                    <td className="px-4 py-2.5 font-mono">$100</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Loose</td>
                    <td className="px-4 py-2.5 font-mono">$100</td>
                    <td className="px-4 py-2.5 font-mono">$10</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="strikes" className="scroll-mt-20 space-y-3 border-t border-border pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">03</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">Two-Strike Death Rule &amp; Censoring</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-muted">
              <li>
                A token is marked dead only after <strong>two consecutive dead checks</strong> at least 50 minutes apart. The recorded death time (<code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">deadAt</code>) is the timestamp of the first of those two checks.
              </li>
              <li>
                One dead check followed by an alive check resets the strike count to 0, absorbing brief API blips or quiet hours. Missing API data never adds a strike.
              </li>
              <li>
                Tokens still alive at the latest check (or at the 14-day follow cap) are <strong>right-censored</strong> at their last check time—never counted as guaranteed survivors.
              </li>
            </ul>
          </section>

          <section id="kaplan-meier" className="scroll-mt-20 space-y-3 border-t border-border pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">04</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">Kaplan-Meier &amp; Confidence Intervals</h2>
            </div>
            <p className="text-muted">
              Survival <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(t)</code> is computed using the Kaplan-Meier product-limit estimator with Greenwood 95% confidence intervals clipped to [0, 1]. Curves and window statistics (<code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(24h)</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(72h)</code>, <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(7d)</code>) are displayed only while at least <strong>30 tokens remain at risk</strong>. Median survival is the smallest <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">t</code> with <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(t) &lt;= 0.5</code>, or &ldquo;not reached&rdquo; without extrapolation.
            </p>
          </section>

          <section id="early-signal" className="scroll-mt-20 space-y-3 border-t border-border pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">05</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">Early-Signal Stratification</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-muted">
              <li>
                At first sight (within 60 minutes of birth), each token&apos;s transaction count so far (buys + sells) is recorded. This is activity by first sight, not a completed first hour, so the panel shows the median first-sight age per tercile. The followed cohort is split into three equal-count terciles: <strong>Low</strong>, <strong>Mid</strong>, and <strong>High</strong> early activity, with a separate Kaplan-Meier curve per tercile.
              </li>
              <li>
                <strong>Strict finding rule:</strong> A headline ratio is shown only when the terciles are monotonic and, at <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">t = 24h</code>, the 95% confidence intervals of the High and Low terciles do not overlap and both have at least 30 tokens at risk. Otherwise, the panel reports &ldquo;No clear difference yet (cohort still maturing)&rdquo;. This is descriptive, not causal.
              </li>
            </ul>
          </section>

          <section id="conditional-odds" className="scroll-mt-20 space-y-3 border-t border-border pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">06</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">Conditional 24h Wallet Odds</h2>
            </div>
            <p className="text-muted">
              For a held launchpad token of age <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">a</code> hours, the Wallet Check computes <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">P(alive at a + 24h | alive at a) = S(a + 24) / S(a)</code> using the launchpad&apos;s curve for the selected alive preset when at least 30 tokens remain at risk (falling back to the all-launchpads curve otherwise). If either <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">a</code> or <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">a + 24</code> lies outside the displayed curve or <code className="rounded bg-surface px-1 py-0.5 font-mono text-xs text-foreground">S(a) = 0</code>, it reports &ldquo;not enough history for this age&rdquo;.
            </p>
          </section>

          <section id="limits" className="hl-card scroll-mt-20 space-y-3 p-5">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-accent">07</span>
              <h2 className="text-lg font-medium tracking-tight text-foreground">What We Cannot See (Limits)</h2>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-muted">
              <li>Launches before the collector started (3 Dec 2026) are not in the followed cohort.</li>
              <li>Sampling takes up to 15 newest launches per launchpad per hourly pass, not every launch; it is a newest-first sample, not a census.</li>
              <li>Time resolution is approximately one hour (collector interval; GitHub Actions cron can delay by several minutes).</li>
              <li>&ldquo;Alive&rdquo; is a liquidity and volume rule, not a judgment of project quality.</li>
              <li>Wash trading can make a dead token look alive. Alive does not mean safe.</li>
              <li>The registry updates hourly, so numbers can lag by up to an hour.</li>
              <li>Data comes from CoinGecko onchain (GeckoTerminal) coverage and may miss pools it does not index.</li>
              <li>Expect a survival cliff just after 24h: launch volume ages out of the rolling 24h-volume window, so many tokens fail the alive rule then even without a sudden change in trading.</li>
              <li>Graduation thresholds and meanings differ by launchpad; a pooled graduation rate mixes unlike events.</li>
              <li>Descriptive analytics only—not financial advice.</li>
            </ol>
          </section>

          <section className="flex flex-wrap items-center gap-4 border-t border-border pt-6 text-xs">
            <a
              href="https://github.com/Anekenonso/Half-Life/tree/master/src/tests"
              target="_blank"
              rel="noopener noreferrer"
              className="hl-btn rounded-full border border-border bg-card px-4 py-2 font-medium text-foreground hover:border-accent hover:text-accent"
            >
              View Unit Tests (KM, Strikes, Parsers)
            </a>
            <Link href="/dashboard" className="font-medium text-accent hover:underline">
              Back to Dashboard
            </Link>
          </section>
        </article>
      </div>
    </div>
  );
}
