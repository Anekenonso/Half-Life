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
      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#1f6b3a]">
          Methodology
        </p>
        <h1 className="text-2xl font-medium tracking-tight text-[#0a0a0a] sm:text-3xl">
          How Half-Life Measures Token Survival
        </h1>
        <p className="max-w-2xl text-sm text-[#525252]">
          Every figure on Half-Life comes from a cohort of Solana launchpad tokens followed from birth without selection on liquidity or outcome.
        </p>
      </header>

      {/* Mobile jump-links */}
      <nav
        aria-label="Methodology sections"
        className="flex flex-wrap gap-1.5 border-b border-black/10 py-3 lg:hidden"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-black/15 bg-white px-3 py-1 font-mono text-[11px] text-[#0a0a0a] hover:border-[#1f6b3a] hover:text-[#1f6b3a]"
          >
            {s.num} {s.label}
          </a>
        ))}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Desktop sticky index */}
        <aside className="hidden lg:block">
          <nav aria-label="Methodology index" className="sticky top-20 space-y-1 border-r border-black/10 pr-4">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-center gap-2.5 rounded px-2 py-1.5 text-xs text-[#525252] transition-colors hover:bg-[#eeeeee] hover:text-[#0a0a0a]"
              >
                <span className="font-mono text-[11px] text-[#1f6b3a]">{s.num}</span>
                <span className="font-medium">{s.label}</span>
              </a>
            ))}
          </nav>
        </aside>

        <article className="max-w-[65ch] space-y-8 text-sm leading-relaxed text-[#0a0a0a]">
          <section id="cohort" className="scroll-mt-20 space-y-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">01</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">Cohort &amp; Entry Rule</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-[#303030]">
              <li>
                <strong className="font-medium text-[#0a0a0a]">Followed from birth:</strong> Every hour, the collector samples up to 15 newest pools per launchpad DEX (<code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">pump-fun</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">meteora-dbc</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">letsbonk-fun</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">raydium-launchlab</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">stonkfun</code>) with zero reserve, volume, or transaction minimums.
              </li>
              <li>
                <strong className="font-medium text-[#0a0a0a]">60-minute entry cap:</strong> Only tokens first seen within 60 minutes of <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">pool_created_at</code> enter the registry. Late entry would bias the cohort toward survivors.
              </li>
              <li>
                <strong className="font-medium text-[#0a0a0a]">Token-level tracking:</strong> Death is judged per token (mint address), not per pool. When a launchpad token graduates to a new AMM pool (such as PumpSwap or Meteora DAMM v2), its original bonding-curve pool empties. Token-level tracking follows the token to its most liquid pool so graduates are never miscounted as dead. Graduation is recorded as a milestone (<code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">graduatedAt</code>).
              </li>
            </ul>
          </section>

          <section id="presets" className="scroll-mt-20 space-y-3 border-t border-black/10 pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">02</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">&ldquo;Alive&rdquo; Presets</h2>
            </div>
            <p className="text-[#303030]">
              A token is alive at an hourly check only if <strong>both</strong> its USD reserve and 24-hour USD volume meet the selected preset thresholds. Half-Life evaluates all three presets on every check:
            </p>
            <div className="hl-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/10 bg-[#f8f8f8] text-[11px] uppercase tracking-wider text-[#525252]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Preset</th>
                    <th className="px-4 py-2.5 font-medium">Minimum Reserve (USD)</th>
                    <th className="px-4 py-2.5 font-medium">Minimum 24h Volume (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.07] text-[#0a0a0a]">
                  <tr>
                    <td className="px-4 py-2.5 font-medium">Strict</td>
                    <td className="px-4 py-2.5 font-mono">$5,000</td>
                    <td className="px-4 py-2.5 font-mono">$1,000</td>
                  </tr>
                  <tr className="bg-[#e8f3ec]">
                    <td className="px-4 py-2.5 font-medium text-[#14532d]">Default</td>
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

          <section id="strikes" className="scroll-mt-20 space-y-3 border-t border-black/10 pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">03</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">Two-Strike Death Rule &amp; Censoring</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-[#303030]">
              <li>
                A token is marked dead only after <strong>two consecutive dead checks</strong> at least 50 minutes apart. The recorded death time (<code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">deadAt</code>) is the timestamp of the first of those two checks.
              </li>
              <li>
                One dead check followed by an alive check resets the strike count to 0, absorbing brief API blips or quiet hours. Missing API data never adds a strike.
              </li>
              <li>
                Tokens still alive at the latest check (or at the 14-day follow cap) are <strong>right-censored</strong> at their last check time—never counted as guaranteed survivors.
              </li>
            </ul>
          </section>

          <section id="kaplan-meier" className="scroll-mt-20 space-y-3 border-t border-black/10 pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">04</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">Kaplan-Meier &amp; Confidence Intervals</h2>
            </div>
            <p className="text-[#303030]">
              Survival <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(t)</code> is computed using the Kaplan-Meier product-limit estimator with Greenwood 95% confidence intervals clipped to [0, 1]. Curves and window statistics (<code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(24h)</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(72h)</code>, <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(7d)</code>) are displayed only while at least <strong>30 tokens remain at risk</strong>. Median survival is the smallest <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">t</code> with <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(t) &lt;= 0.5</code>, or &ldquo;not reached&rdquo; without extrapolation.
            </p>
          </section>

          <section id="early-signal" className="scroll-mt-20 space-y-3 border-t border-black/10 pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">05</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">Early-Signal Stratification</h2>
            </div>
            <ul className="list-disc space-y-2 pl-5 text-[#303030]">
              <li>
                At first sight (within 60 minutes of birth), each token&apos;s first-hour transaction count (buys + sells) is recorded. The followed cohort is split into three equal-count terciles: <strong>Low</strong>, <strong>Mid</strong>, and <strong>High</strong> first-hour activity, with a separate Kaplan-Meier curve per tercile.
              </li>
              <li>
                <strong>Strict finding rule:</strong> A headline ratio is shown only when, at <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">t = 24h</code>, the 95% confidence intervals of the High and Low terciles do not overlap and both have at least 30 tokens at risk. Otherwise, the panel reports &ldquo;No clear difference yet (cohort still maturing)&rdquo;. This is descriptive, not causal.
              </li>
            </ul>
          </section>

          <section id="conditional-odds" className="scroll-mt-20 space-y-3 border-t border-black/10 pt-6">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">06</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">Conditional 24h Wallet Odds</h2>
            </div>
            <p className="text-[#303030]">
              For a held launchpad token of age <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">a</code> hours, the Wallet Check computes <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">P(alive at a + 24h | alive at a) = S(a + 24) / S(a)</code> using the launchpad&apos;s Default curve when at least 30 tokens remain at risk (falling back to the all-launchpads curve otherwise). If either <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">a</code> or <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">a + 24</code> lies outside the displayed curve or <code className="rounded bg-[#eeeeee] px-1 py-0.5 font-mono text-xs text-[#0a0a0a]">S(a) = 0</code>, it reports &ldquo;not enough history for this age&rdquo;.
            </p>
          </section>

          <section id="limits" className="hl-card scroll-mt-20 space-y-3 p-5">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-xs text-[#1f6b3a]">07</span>
              <h2 className="text-lg font-medium tracking-tight text-[#0a0a0a]">What We Cannot See (Limits)</h2>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-[#303030]">
              <li>Launches before the collector started (3 Dec 2026) are not in the followed cohort.</li>
              <li>Sampling takes up to 15 newest launches per launchpad per hourly pass, not every launch.</li>
              <li>Time resolution is approximately one hour (collector interval; GitHub Actions cron can delay by several minutes).</li>
              <li>&ldquo;Alive&rdquo; is a liquidity and volume rule, not a judgment of project quality.</li>
              <li>Wash trading can make a dead token look alive. Alive does not mean safe.</li>
              <li>The registry updates hourly, so numbers can lag by up to an hour.</li>
              <li>Data comes from CoinGecko onchain (GeckoTerminal) coverage and may miss pools it does not index.</li>
              <li>Descriptive analytics only—not financial advice.</li>
            </ol>
          </section>

          <section className="flex flex-wrap items-center gap-4 border-t border-black/10 pt-6 text-xs">
            <a
              href="https://github.com/Anekenonso/Half-Life/tree/master/src/tests"
              target="_blank"
              rel="noopener noreferrer"
              className="hl-btn rounded-full border border-black/15 bg-white px-4 py-2 font-medium text-[#0a0a0a] hover:border-[#1f6b3a] hover:text-[#1f6b3a]"
            >
              View Unit Tests (KM, Strikes, Parsers)
            </a>
            <Link href="/dashboard" className="font-medium text-[#1f6b3a] hover:underline">
              Back to Dashboard
            </Link>
          </section>
        </article>
      </div>
    </div>
  );
}
