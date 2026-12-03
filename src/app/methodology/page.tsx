import Link from 'next/link';

export default function MethodologyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-zinc-300">
      <header className="space-y-2 border-b border-zinc-800 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
          Methodology
        </p>
        <h1 className="text-2xl font-semibold text-zinc-100">
          How Half-Life Measures Token Survival
        </h1>
        <p className="text-zinc-400">
          Every figure on Half-Life comes from a cohort of Solana launchpad tokens followed from birth without selection on liquidity or outcome.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-100">1. Cohort &amp; Entry Rule</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-zinc-100">Followed from birth:</strong> Every hour, the collector samples up to 15 newest pools per launchpad DEX (<code className="font-mono text-xs text-zinc-200">pump-fun</code>, <code className="font-mono text-xs text-zinc-200">meteora-dbc</code>, <code className="font-mono text-xs text-zinc-200">letsbonk-fun</code>, <code className="font-mono text-xs text-zinc-200">raydium-launchlab</code>, <code className="font-mono text-xs text-zinc-200">stonkfun</code>) with zero reserve, volume, or transaction minimums.
          </li>
          <li>
            <strong className="text-zinc-100">60-minute entry cap:</strong> Only tokens first seen within 60 minutes of <code className="font-mono text-xs text-zinc-200">pool_created_at</code> enter the registry. Late entry would bias the cohort toward survivors.
          </li>
          <li>
            <strong className="text-zinc-100">Token-level tracking:</strong> Death is judged per token (mint address), not per pool. When a launchpad token graduates to a new AMM pool (such as PumpSwap or Meteora DAMM v2), its original bonding-curve pool empties. Token-level tracking follows the token to its most liquid pool so graduates are never miscounted as dead. Graduation is recorded as a milestone (<code className="font-mono text-xs text-zinc-200">graduatedAt</code>).
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-100">2. &ldquo;Alive&rdquo; Presets</h2>
        <p>
          A token is alive at an hourly check only if <strong>both</strong> its USD reserve and 24-hour USD volume meet the selected preset thresholds. Half-Life evaluates all three presets on every check:
        </p>
        <div className="overflow-x-auto rounded-lg border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/70 text-zinc-400">
              <tr>
                <th className="px-4 py-2.5 font-medium">Preset</th>
                <th className="px-4 py-2.5 font-medium">Minimum Reserve (USD)</th>
                <th className="px-4 py-2.5 font-medium">Minimum 24h Volume (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              <tr>
                <td className="px-4 py-2.5 font-medium">Strict</td>
                <td className="px-4 py-2.5 font-mono">$5,000</td>
                <td className="px-4 py-2.5 font-mono">$1,000</td>
              </tr>
              <tr className="bg-emerald-950/20">
                <td className="px-4 py-2.5 font-medium text-emerald-300">Default</td>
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

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-100">3. Two-Strike Death Rule &amp; Censoring</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            A token is marked dead only after <strong>two consecutive dead checks</strong> at least 50 minutes apart. The recorded death time (<code className="font-mono text-xs text-zinc-200">deadAt</code>) is the timestamp of the first of those two checks.
          </li>
          <li>
            One dead check followed by an alive check resets the strike count to 0, absorbing brief API blips or quiet hours. Missing API data never adds a strike.
          </li>
          <li>
            Tokens still alive at the latest check (or at the 14-day follow cap) are <strong>right-censored</strong> at their last check time—never counted as guaranteed survivors.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-100">4. Kaplan-Meier &amp; Confidence Intervals</h2>
        <p>
          Survival <code className="font-mono text-xs text-zinc-200">S(t)</code> is computed using the Kaplan-Meier product-limit estimator with Greenwood 95% confidence intervals clipped to [0, 1]. Curves and window statistics (<code className="font-mono text-xs text-zinc-200">S(24h)</code>, <code className="font-mono text-xs text-zinc-200">S(72h)</code>, <code className="font-mono text-xs text-zinc-200">S(7d)</code>) are displayed only while at least <strong>30 tokens remain at risk</strong>. Median survival is the smallest <code className="font-mono text-xs text-zinc-200">t</code> with <code className="font-mono text-xs text-zinc-200">S(t) &lt;= 0.5</code>, or &ldquo;not reached&rdquo; without extrapolation.
        </p>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
        <h2 className="text-lg font-semibold text-zinc-100">5. What We Cannot See (Limits)</h2>
        <ol className="list-decimal space-y-1.5 pl-5 text-zinc-300">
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

      <section className="flex flex-wrap items-center gap-4 border-t border-zinc-800 pt-6 text-xs">
        <a
          href="https://github.com/Anekenonso/Half-Life/tree/master/src/tests"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-medium text-zinc-200 hover:border-emerald-500"
        >
          View Unit Tests (KM, Strikes, Parsers)
        </a>
        <Link href="/" className="text-emerald-400 hover:underline">
          Back to Dashboard
        </Link>
      </section>
    </article>
  );
}
