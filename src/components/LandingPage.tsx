/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { CompareRow, StatsResponse, SurvivorsResponse } from '@/lib/stats';
import type { EarlySignalResult } from '@/lib/survival';
import { formatAgeHours, formatUsd, truncateMint } from '@/lib/format';
import { HalfLifeMark } from './HalfLifeMark';
import { LandingRuntime } from './LandingRuntime';
import { TaglineReveal } from './TaglineReveal';

function ButtonArrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M6 2l4 4-4 4" />
    </svg>
  );
}

interface LandingPageProps {
  stats: StatsResponse;
  compare: CompareRow[];
  earlySignal: EarlySignalResult;
  survivors: SurvivorsResponse;
}

function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function LandingPage({
  stats,
  compare,
  earlySignal,
  survivors,
}: LandingPageProps) {
  const s24 = stats.headline.s24;
  const s72 = stats.headline.s72;
  const topToken = survivors.items[0] ?? null;
  const heroTokens = survivors.items.slice(0, 7);
  const appTokens = survivors.items.slice(0, 7);

  const diagramSpec = JSON.stringify({
    layout: 'hub',
    alt: 'Half-Life data pipeline connecting Solana RPC, GitHub Actions, Next.js, React, TypeScript, and Vercel',
    center: { label: 'Half-Life', icon: 'text:HL' },
    spokes: [
      { label: 'Solana RPC', icon: 'si:solana', meta: 'SPL + 2022' },
      { label: 'GitHub Actions', icon: 'github-actions', meta: 'Hourly run' },
      { label: 'Next.js', icon: 'nextjs', meta: 'App Router' },
      { label: 'React', icon: 'react', meta: 'Live UI' },
      { label: 'TypeScript', icon: 'typescript', meta: 'Strict' },
      { label: 'Vercel', icon: 'vercel', meta: 'Edge & API' },
    ],
  });

  return (
    <>
      <header className="nav nav--centre">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <a className="nav__logo" href="#top">
            <HalfLifeMark size={20} />
            <span>Half-Life</span>
          </a>
          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#app">
                Cohort
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#chapters">
                How it works
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#stack">
                Stack
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#limits">
                Limits
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#faq">
                FAQ
              </a>
            </div>
          </nav>
          <div className="nav__actions">
            <Link className="nav__link" href="/wallet">
              Wallet Check
            </Link>
            <Link className="btn btn--primary" href="/dashboard">
              <span>See live cohort</span>
              <ButtonArrow />
            </Link>
          </div>
          <button
            className="nav__toggle"
            type="button"
            aria-expanded="false"
            aria-label="Menu"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path
                d="M2 5h14M2 13h14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* 1. HERO (collage) */}
        <section
          className="hero hero--collage"
          data-enter="off"
          aria-labelledby="hero-h"
        >
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <h1 id="hero-h" style={{ backgroundImage: "linear-gradient(to right, #000000, #666666)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                  See which Solana launchpad tokens survive
                </h1>
                <p className="hero__lead">
                  Half-Life samples fresh Solana launches hourly, tracks each
                  token across bonding curve graduation, and plots survival
                  curves with confidence bands plus read only wallet checks.
                </p>
                <div className="btn-row">
 <Link className="btn btn--primary" href="/dashboard">
  <span>See live cohort</span>
  <ButtonArrow />
 </Link>
 </div>
                <p className="hero__proof">
                  Tracks {stats.n} tokens across {stats.launchpads.length}
                  launchpads with a 60 min entry cap.
</p>
              </div>

              <div
                className="hero__art hl-hero-art span-6 start-7"
                role="img"
                aria-label="Half-Life cohort window showing followed Solana tokens and 24h Kaplan Meier survival odds"
              >
                <div
                  className="ly-piece ly-piece--main hl-win ui"
                  aria-hidden="true"
                >
                  <div className="hl-win__bar">
                    <span className="hl-win__dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>Half-Life · {stats.n} tokens</span>
                  </div>
                  <div className="hl-win__body">
                    <div className="hl-win__side">
                      <span className="is-on">All launchpads</span>
                      {stats.launchpads.slice(0, 5).map((lpId) => (
                        <span key={lpId}>{lpId}</span>
                      ))}
                    </div>
                    <div className="hl-win__main">
                      <div className="hl-win__head">
                        <h4>Followed tokens</h4>
                        <span className="hl-chip">Default</span>
                      </div>
                      <div className="hl-win__rows">
                        {heroTokens.map((tok) => (
                          <div className="hl-win__row" key={tok.mint}>
                            <div>
                              <strong>
                                {tok.sym || truncateMint(tok.mint)}
                              </strong>
                              <small>{tok.dex}</small>
                            </div>
                            <span className="hl-num hl-hide-sm">
                              {formatUsd(tok.res)}
                            </span>
                            <span className="hl-num">
                              {formatAgeHours(tok.ageHours)}
                            </span>
                            <span
                              className={
                                tok.strikes === 0
                                  ? 'hl-chip'
                                  : 'hl-chip hl-chip--dead'
                              }
                            >
                              {tok.strikes === 0 ? 'Alive' : '1 strike'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="ly-piece ly-piece--note hl-note-card ui"
                  aria-hidden="true"
                >
                  <div className="hl-note-card__head">
                    <h5>24h Kaplan Meier</h5>
                    <span className="hl-chip">95% CI</span>
                  </div>
                  <div className="hl-note-line">
                    <span>S(24h) survival</span>
                    <b>{s24 ? formatPct(s24.s) : 'Maturing'}</b>
                  </div>
                  <div className="hl-note-line">
                    <span>Greenwood interval</span>
                    <b>
                      {s24
                        ? `${formatPct(s24.lo)}–${formatPct(s24.hi)}`
                        : 'n < 30'}
                    </b>
                  </div>
                  <div className="hl-note-line">
                    <span>Cohort size</span>
                    <b>{stats.n} tokens</b>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 1b. TAGLINE REVEAL */}
<TaglineReveal />

{/* 1c. BENEFITS */}
<section
 className="section"
 id="benefits"
 aria-labelledby="benefits-h"
>
<div className="wrap">
<div className="section-head">
<h2 id="benefits-h">Why Half-Life</h2>
</div>
<ul className="rows">
<li>
<span className="rows__name">
Follow every token from birth
<small>Hourly sampling with a 60 min entry cap keeps the cohort free of survivor bias.</small>
</span>
<span className="rows__value hl-mono">15 / DEX / hr</span>
</li>
<li>
<span className="rows__name">
Read survival with confidence
<small>Kaplan Meier curves with 95% confidence bands for 24h and 72h windows.</small>
</span>
<span className="rows__value hl-mono">95% CI</span>
</li>
<li>
<span className="rows__name">
Compare launchpads by survival
<small>Per launchpad 24h survival from the followed cohort.</small>
</span>
<span className="rows__value hl-mono">{stats.launchpads.length} launchpads</span>
</li>
<li>
<span className="rows__name">
Test early signals
<small>First hour activity terciles show whether early activity predicts 24h survival.</small>
</span>
<span className="rows__value hl-mono">1.5x</span>
</li>
<li>
<span className="rows__name">
Check any wallet read only
<small>Conditional 24h survival odds for SPL and Token 2022 holdings, zero signatures.</small>
</span>
<span className="rows__value hl-mono">Read only</span>
</li>
</ul>
</div>
</section>

{/* 2. APP-FRAME (live cohort research window) */}
        <section
          className="section"
          id="app"
          aria-labelledby="app-h"
        >
          <div className="wrap">
            <div className="grid grid--top">
              <div className="span-5">
                <h2 id="app-h">Half-Life cohort window</h2>
              </div>
              <div className="span-6 start-7">
                <p className="t-lead">
                  Filter by launchpad, switch between Strict, Default, and Loose
                  alive rules, and inspect any mint&apos;s reserve, volume, and
                  security signals.{' '}
                  <Link className="link" href="/dashboard">
                    Open full dashboard
                  </Link>
                </p>
              </div>
            </div>

            <div
              className="ui app fill"
              role="img"
              aria-label="Half-Life cohort list beside the selected Solana token detail view"
            >
              <div className="app__pane app__pane--list">
                <div className="hl-pane-head">
                  <p className="hl-pane-title">Followed tokens</p>
                  <span className="t-label muted">Default preset</span>
                </div>
                <div className="hl-win__rows">
                  {appTokens.map((tok) => (
                    <div className="hl-win__row" key={tok.mint}>
                      <div>
                        <strong>{tok.sym || truncateMint(tok.mint)}</strong>
                        <small>{tok.dex}</small>
                      </div>
                      <span className="hl-num hl-hide-sm">
                        {formatUsd(tok.res)}
                      </span>
                      <span className="hl-num">{formatUsd(tok.vol24)}</span>
                      <span
                        className={
                          tok.strikes === 0
                            ? 'hl-chip'
                            : 'hl-chip hl-chip--dead'
                        }
                      >
                        {tok.strikes === 0 ? 'Alive' : '1 strike'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="app__pane app__pane--open">
                <div className="hl-pane-head">
                  <p className="hl-pane-title">
                    {topToken
                      ? `${topToken.sym || truncateMint(topToken.mint)} · ${topToken.dex}`
                      : 'Cohort overview'}
                  </p>
                  <span className="hl-chip">
                    {topToken?.grad !== null ? 'Graduated' : 'Bonding curve'}
                  </span>
                </div>
                <p className="t-small muted">
                  Mint:{' '}
                  <span className="hl-mono">
                    {topToken ? truncateMint(topToken.mint) : 'Pending'}
                  </span>
                </p>
                <div className="hl-kv-grid">
                  <div className="hl-kv">
                    <span>Reserve (USD)</span>
                    <strong>
                      {topToken ? formatUsd(topToken.res) : '—'}
                    </strong>
                  </div>
                  <div className="hl-kv">
                    <span>24h Volume</span>
                    <strong>
                      {topToken ? formatUsd(topToken.vol24) : '—'}
                    </strong>
                  </div>
                  <div className="hl-kv">
                    <span>Observed age</span>
                    <strong>
                      {topToken ? formatAgeHours(topToken.ageHours) : '—'}
                    </strong>
                  </div>
                </div>
                <ul className="rows">
                  <li>
                    <span className="rows__name">S(24h) cohort survival</span>
                    <span className="rows__value hl-mono">
                      {s24 ? formatPct(s24.s) : 'Maturing'}
                    </span>
                  </li>
                  <li>
                    <span className="rows__name">S(72h) cohort survival</span>
                    <span className="rows__value hl-mono">
                      {s72 ? formatPct(s72.s) : 'Maturing'}
                    </span>
                  </li>
                  <li>
                    <span className="rows__name">Graduation rate</span>
                    <span className="rows__value hl-mono">
                      {stats.gradPct.toFixed(1)}%
                    </span>
                  </li>
                  <li>
                    <span className="rows__name">Median life</span>
                    <span className="rows__value hl-mono">
                      {stats.medianHours !== null
                        ? `${stats.medianHours.toFixed(1)}h`
                        : 'Above 50%'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 3. PINNED-CHAPTERS (2H dealt moment) */}
        <section
          className="section"
          id="chapters"
          data-moment="pinned-chapters"
          aria-labelledby="chapters-h"
        >
          <div className="wrap mo-pc__grid">
            <div className="mo-pc__text">
              <h2 id="chapters-h">How it works</h2>
              <ol className="mo-pc__steps">
                <li className="mo-pc__step">
                  <h3>Half-Life cohort entry</h3>
                  <p>
                    The hourly collector samples up to 15 newest pools per DEX
                    with zero liquidity filters and a 60 min entry cap.
                  </p>
                  <figure className="mo-pc__visual">
                    <div className="hl-chapter-panel ui">
                      <div>
                        <span className="t-label muted">
                          Step 1 · Entry &amp; two strike rule
                        </span>
                        <h4>Zero survivor bias on entry</h4>
                      </div>
                      <ul className="rows">
                        <li>
                          <span className="rows__name">Entry age cap</span>
                          <span className="rows__value hl-mono">60 min</span>
                        </li>
                        <li>
                          <span className="rows__name">Sample rate</span>
                          <span className="rows__value hl-mono">
                            15 / DEX / hr
                          </span>
                        </li>
                        <li>
                          <span className="rows__name">Death confirmation</span>
                          <span className="rows__value hl-mono">
                            2 strikes (&ge;50m)
                          </span>
                        </li>
                      </ul>
                    </div>
                  </figure>
                </li>

                <li className="mo-pc__step">
                  <h3>Half-Life signal terciles</h3>
                  <p>
                    Tokens split into terciles by first hour reserve and volume
                    to test whether early activity predicts 24h survival.
                  </p>
                  <figure className="mo-pc__visual">
                    <div className="hl-chapter-panel ui">
                      <div>
                        <span className="t-label muted">
                          Step 2 · Early signal terciles
                        </span>
                        <h4>First hour activity splits</h4>
                      </div>
                      <ul className="rows">
                        <li>
                          <span className="rows__name">
                            Low 1h activity tercile
                          </span>
                          <span className="rows__value hl-mono">
                            {earlySignal.terciles[0]?.s24
                              ? formatPct(earlySignal.terciles[0].s24.s)
                              : 'Maturing'}
                          </span>
                        </li>
                        <li>
                          <span className="rows__name">
                            High 1h activity tercile
                          </span>
                          <span className="rows__value hl-mono">
                            {earlySignal.terciles[2]?.s24
                              ? formatPct(earlySignal.terciles[2].s24.s)
                              : 'Maturing'}
                          </span>
                        </li>
                        <li>
                          <span className="rows__name">Sampled cohort</span>
                          <span className="rows__value hl-mono">
                            {stats.n} tokens
                          </span>
                        </li>
                      </ul>
                    </div>
                  </figure>
                </li>

                <li className="mo-pc__step">
                  <h3>Half-Life wallet check</h3>
                  <p>
                    Connect Phantom or Solflare or paste a public address to map
                    SPL and Token 2022 holdings to 24h survival odds.
                  </p>
                  <figure className="mo-pc__visual">
                    <div className="hl-chapter-panel ui">
                      <div>
                        <span className="t-label muted">
                          Step 3 · Conditional odds
                        </span>
                        <h4>Read only SPL &amp; Token 2022 check</h4>
                      </div>
                      <ul className="rows">
                        <li>
                          <span className="rows__name">Signatures asked</span>
                          <span className="rows__value hl-mono">
                            0 (read only)
                          </span>
                        </li>
                        <li>
                          <span className="rows__name">Token programs</span>
                          <span className="rows__value hl-mono">
                            SPL &amp; Token 2022
                          </span>
                        </li>
                        <li>
                          <span className="rows__name">Output metric</span>
                          <span className="rows__value hl-mono">
                            P(alive +24h | a)
                          </span>
                        </li>
                      </ul>
                    </div>
                  </figure>
                </li>
              </ol>
            </div>
            <div className="mo-pc__visuals frame" />
          </div>
        </section>

        {/* 4. INTEGRATIONS & TRACKED LAUNCHPADS (text left, visual right) */}
        <section className="section" id="stack" aria-labelledby="stack-h">
          <div className="wrap">
            <div className="grid grid--top">
              <div className="span-5">
                <h2 id="stack-h">Half-Life data stack</h2>
              </div>
              <div className="span-6 start-7">
                <p className="t-lead">
                  An hourly GitHub Actions collector reads CoinGecko on chain
                  pools, publishes to the registry, and serves Next.js routes on
                  Vercel.
                </p>
              </div>
            </div>

            <div className="grid grid--top" style={{ marginTop: 'var(--s-7)' }}>
              <div className="span-5">
                <h3>Half-Life launchpads</h3>
                <ul className="rows">
                  {compare.slice(0, 5).map((row) => (
                    <li key={row.lp}>
                      <span className="rows__name">
                        {row.lp}
                        <small className="hl-mono">n = {row.n}</small>
                      </span>
                      <span className="rows__value hl-mono">
                        {row.s24 ? formatPct(row.s24.s) : 'Maturing'}
                      </span>
                    </li>
                  ))}
                  <li>
                    <span className="rows__name">
                      <span className="ic-chip">
                        <img src="/assets/icons/github-actions.svg" alt="" className="ic ic-20" />
                        CoinGecko Onchain
                      </span>
                      <small className="hl-mono">Hourly Megafilter</small>
                    </span>
                    <span className="rows__value hl-mono">15 / DEX / hr</span>
                  </li>
                  <li>
                    <span className="rows__name">
                      <span className="ic-chip">
                        <img src="/assets/icons/solana.svg" alt="" className="ic ic-20" />
                        Solana RPC
                      </span>
                      <small className="hl-mono">Read only wallet check</small>
                    </span>
                    <span className="rows__value hl-mono">SPL + 2022</span>
                  </li>
                </ul>
              </div>
              <div className="panel span-6 start-7 hl-diagram-panel">
                <div
                  className="dg"
                  data-icon-base="/assets/icons/"
                  data-diagram={diagramSpec}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. ALIVE RULES & LIMITS (text left, visual right) */}
        <section
          className="section ground-surface"
          id="limits"
          aria-labelledby="limits-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="limits-h">Half-Life presets and limits</h2>
            </div>

            <div className="grid grid--top">
              <div className="span-5">
                <h3>Half-Life alive presets</h3>
                <ul className="rows">
                  <li>
                    <span className="rows__name">
                      Strict
                      <small>Minimum $5,000 reserve</small>
                    </span>
                    <span className="rows__value hl-mono">$1,000 24h vol</span>
                  </li>
                  <li>
                    <span className="rows__name">
                      Default
                      <small>Minimum $1,000 reserve</small>
                    </span>
                    <span className="rows__value hl-mono">$100 24h vol</span>
                  </li>
                  <li>
                    <span className="rows__name">
                      Loose
                      <small>Minimum $100 reserve</small>
                    </span>
                    <span className="rows__value hl-mono">$10 24h vol</span>
                  </li>
                  <li>
                    <span className="rows__name">
                      Minimum risk set
                      <small>Truncates below 30 tokens</small>
                    </span>
                    <span className="rows__value hl-mono">n &ge; 30</span>
                  </li>
                  <li>
                    <span className="rows__name">
                      Full documentation
                      <small>Two strike rule and caveats</small>
                    </span>
                    <span className="rows__value">
                      <Link className="hl-dark-link" href="/methodology">
                        Methodology
                      </Link>
                    </span>
                  </li>
                </ul>
              </div>

              <div className="span-6 start-7">
                <div
                  className="hl-preset-bars ui"
                  role="img"
                  aria-label="Reserve thresholds across Strict, Default, and Loose alive presets"
                >
                  <div className="hl-bar-row">
                    <div className="hl-bar-row__top">
                      <span>Strict reserve floor</span>
                      <span className="hl-mono">$5,000</span>
                    </div>
                    <div className="hl-bar-track">
                      <div className="hl-bar-fill" style={{ width: '100%' }} />
                    </div>
                  </div>
                  <div className="hl-bar-row">
                    <div className="hl-bar-row__top">
                      <span>Default reserve floor</span>
                      <span className="hl-mono">$1,000</span>
                    </div>
                    <div className="hl-bar-track">
                      <div className="hl-bar-fill" style={{ width: '40%' }} />
                    </div>
                  </div>
                  <div className="hl-bar-row">
                    <div className="hl-bar-row__top">
                      <span>Loose reserve floor</span>
                      <span className="hl-mono">$100</span>
                    </div>
                    <div className="hl-bar-track">
                      <div className="hl-bar-fill" style={{ width: '12%' }} />
                    </div>
                  </div>
                  <div className="hl-bar-row">
                    <div className="hl-bar-row__top">
                      <span>Follow window</span>
                      <span className="hl-mono">14 days (hourly)</span>
                    </div>
                    <div className="hl-bar-track">
                      <div className="hl-bar-fill" style={{ width: '72%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section className="section" id="faq" aria-labelledby="faq-h">
          <div className="wrap grid grid--top">
            <div className="span-5">
              <h2 id="faq-h">Half-Life questions</h2>
              <p className="t-lead muted">
                Every threshold, censoring rule, and data limit is documented in
                full.
              </p>
              <Link className="link" href="/methodology">
                Read full methodology
              </Link>

              <div className="hl-faq-card ui">
                <div className="hl-faq-card__item">
                  <img
                    src="/assets/icons/ui-shield-check.svg"
                    alt=""
                    className="ic ic-24"
                    aria-hidden="true"
                  />
                  <span>Read only wallet check, zero signatures</span>
                </div>
                <div className="hl-faq-card__item">
                  <img
                    src="/assets/icons/ui-activity.svg"
                    alt=""
                    className="ic ic-24"
                    aria-hidden="true"
                  />
                  <span>Greenwood 95% intervals on every curve</span>
                </div>
                <div className="hl-faq-card__item">
                  <img
                    src="/assets/icons/ui-wallet.svg"
                    alt=""
                    className="ic ic-24"
                    aria-hidden="true"
                  />
                  <span>SPL and Token 2022 mint mapping</span>
                </div>
              </div>
            </div>

            <div className="span-6 start-7">
              <dl className="faq">
                <details className="faq__item">
                  <summary>
                    <h3>Does wallet check request a signature?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    No. Wallet Check is read only: it queries public SPL and
                    Token 2022 balances via Solana RPC and never prompts for a
                    signature or transaction.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>Why truncate curves below 30 tokens?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    Small risk sets produce wide, unstable Kaplan Meier jumps.
                    Half-Life hides or truncates estimates whenever fewer than
                    30 tokens remain at risk.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>What happens when a token graduates?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    Death is tracked at the token mint level, not per pool. When
                    a token graduates to an AMM such as PumpSwap or Meteora DAMM
                    v2, Half-Life follows its most liquid pool.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>How does Half-Life&apos;s two strike rule work?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    A token is marked dead only after two consecutive dead
                    hourly checks at least 50 minutes apart. Missing API data
                    never adds a strike.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>Where does Half-Life market data come from?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    Pool creation timestamps, reserves, 24h volumes, and
                    security info come from the CoinGecko Onchain API
                    (GeckoTerminal).
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>How often is data updated?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    The registry updates hourly from the collector.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>What are the alive presets?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    Strict, Default, and Loose set minimum reserve and 24h
                    volume thresholds.
                  </div>
                </details>
                <details className="faq__item">
                  <summary>
                    <h3>Is this financial advice?</h3>
                    <svg className="faq__chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </summary>
                  <div className="faq__answer">
                    No. Descriptive survival analytics only.
                  </div>
                </details>
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--word">
            <div className="closing__head">
              <h2 id="close-h">Half-Life live cohort</h2>
              <Link className="btn btn--primary" href="/dashboard">
                <span>See live cohort</span>
                <ButtonArrow />
              </Link>
            </div>
            <p className="close--word__name" aria-hidden="true">
              Half-Life
            </p>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-5">
                <a className="nav__logo" href="#top">
                  <HalfLifeMark size={20} />
                  <span>Half-Life</span>
                </a>
                <p className="footer__lede">
                  See which Solana launchpad tokens survive.
                </p>
              </div>
              <div className="span-2 footer__col">
                <h3>Cohort</h3>
                <ul>
                  <li>
                    <Link href="/dashboard">Live dashboard</Link>
                  </li>
                  <li>
                    <a href="#app">Cohort window</a>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Method</h3>
                <ul>
                  <li>
                    <a href="#chapters">How it works</a>
                  </li>
                  <li>
                    <a href="#limits">Alive presets</a>
                  </li>
                  <li>
                    <Link href="/methodology">Full methodology</Link>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Stack</h3>
                <ul>
                  <li>
                    <a href="#stack">Data pipeline</a>
                  </li>
                  <li>
                    <Link href="/wallet">Wallet Check</Link>
                  </li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Resources</h3>
                <ul>
                  <li>
                    <a href="#faq">Questions</a>
                  </li>
                  <li>
                    <a
                      href="https://github.com/Anekenonso/Half-Life"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Source
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="footer__legal">
              <span>Half-Life &middot; 2026</span>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/methodology">Methodology &amp; Limits</Link>
              <a
                href="https://www.coingecko.com/en/api"
                target="_blank"
                rel="noopener noreferrer"
              >
                Data by CoinGecko API
              </a>
              <span className="muted">
                Descriptive survival analytics only. Not financial advice.
              </span>
            </div>
          </div>
        </div>
      </footer>

      <nav className="actionbar" aria-label="Quick action">
        <Link className="btn btn--primary" href="/dashboard">
          See live cohort
        </Link>
      </nav>

      <LandingRuntime />
    </>
  );
}
