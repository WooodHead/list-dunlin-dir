import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  items,
  SLIDER_STEPS,
  SEND_CADENCES,
  estimateEspCost,
  basisLabelKey,
  formatUsd,
  getLogoPath,
  getPreviewPath,
  type BillingCycle,
  type EspItem,
} from "../lib/catalog";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import { categoryLabel, labels } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";
import type { CliffScenario, ComparisonPair } from "../data/collections";

function ToolLogo({ item, size = 32 }: { item: EspItem; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className="ld-monogram"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {item.name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={getLogoPath(item.slug)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className="ld-logo"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

export function Detail({ item, locale }: { item: EspItem; locale: SiteLocale }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [stepIdx, setStepIdx] = useState(4);
  const [sends, setSends] = useState(4);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const subs = SLIDER_STEPS[stepIdx] ?? 10000;
  const est = estimateEspCost(item, subs, sends, cycle);
  const vp = item.verifiedPrice;

  const related = useMemo(() => {
    return items
      .filter((i) => i.slug !== item.slug && i.category === item.category)
      .slice(0, 6);
  }, [item.slug, item.category]);

  return (
    <main className="ld-wrap ld-detail">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <div className="ld-detail-head">
        <div className="ld-ident-lg">
          <ToolLogo item={item} size={56} />
          <div>
            <h1 style={{ margin: "0 0 6px" }}>{item.name}</h1>
            <p className="ld-muted" style={{ margin: 0 }}>{categoryLabel(item.category, locale)}</p>
          </div>
        </div>
        <div className="ld-hero-cta">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="ld-btn-primary">
            {t.visit}
          </a>
          <Link to="/$" params={{ _splat: "submit" }} className="ld-btn-outline" onClick={() => trackEvent("claim_clicked", item.slug)}>
            {t.claimLink}
          </Link>
        </div>
      </div>

      <div className="ld-detail-grid">
        <div>
          <img
            src={getPreviewPath(item.slug)}
            alt={`${item.name} official website preview`}
            className="ld-preview"
            width={1280}
            height={800}
          />
          {vp && (
            <div className="ld-table-wrap">
              <h3>{isZh ? "各订阅规模年费估算（点击滑块实时调整）" : "Estimated annual cost across subscriber tiers"}</h3>
              <table>
                <thead>
                  <tr>
                    <th>{t.stageSubscribers}</th>
                    <th>{t.stageEmailsMo}</th>
                    <th>{isZh ? "月费估算" : "Monthly"}</th>
                    <th>{t.colTotal}</th>
                  </tr>
                </thead>
                <tbody className="ld-mono">
                  {[1000, 5000, 10000, 25000, 50000, 100000].map((n) => {
                    const rowEst = estimateEspCost(item, n, sends, cycle)!;
                    return (
                      <tr key={n}>
                        <td>{n.toLocaleString("en-US")}</td>
                        <td>{rowEst.emailsMo.toLocaleString("en-US")}</td>
                        <td>{formatUsd(rowEst.monthlyUsd)}</td>
                        <td style={{ fontWeight: 700 }}>{formatUsd(rowEst.annualTotalUsd)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="ld-card">
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>{t.detailTitle}</h2>
          <p style={{ margin: "0 0 16px" }}>{item.summary}</p>
          <dl className="ld-dl">
            <div className="ld-dl-row">
              <dt>{t.detailCategory}</dt>
              <dd>{categoryLabel(item.category, locale)}</dd>
            </div>
            <div className="ld-dl-row">
              <dt>{t.detailChecked}</dt>
              <dd className="ld-mono">{item.verifiedAt}</dd>
            </div>
            <div className="ld-dl-row">
              <dt>{t.detailPlan}</dt>
              <dd>{vp ? vp.planName : t.unreviewed}</dd>
            </div>
            {vp && (
              <div className="ld-dl-row">
                <dt>{t.colBasis}</dt>
                <dd>{t[basisLabelKey(vp.basis)]}</dd>
              </div>
            )}
            <div className="ld-dl-row">
              <dt>{t.detailSource}</dt>
              <dd>
                <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cobalt)" }}>
                  {new URL(item.url).hostname.replace(/^www\./, "")}
                </a>
              </dd>
            </div>
            {vp && (
              <div className="ld-dl-row">
                <dt>{t.detailPriceSource}</dt>
                <dd>
                  <a
                    href={vp.priceSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--cobalt)" }}
                    onClick={() => trackEvent("price_opened", item.slug)}
                  >
                    {isZh ? "官方价格页" : "Official pricing"}
                  </a>
                </dd>
              </div>
            )}
          </dl>

          {vp && est && (
            <div className="ld-mt" style={{ paddingTop: 14 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                {t.stageSubscribers}: <span className="ld-mono">{subs.toLocaleString("en-US")}</span>
              </label>
              <input
                type="range"
                className="ld-slider"
                min={0}
                max={SLIDER_STEPS.length - 1}
                step={1}
                value={stepIdx}
                onChange={(e) => setStepIdx(Number(e.target.value))}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div className="ld-seg-light">
                  {([2, 4, 8, 20] as const).map((s) => (
                    <button key={s} type="button" className={sends === s ? "is-on" : ""} onClick={() => setSends(s)}>
                      {s}×
                    </button>
                  ))}
                </div>
                <div className="ld-seg-light">
                  <button type="button" className={cycle === "annual" ? "is-on" : ""} onClick={() => setCycle("annual")}>{t.cycleAnnual}</button>
                  <button type="button" className={cycle === "monthly" ? "is-on" : ""} onClick={() => setCycle("monthly")}>{t.cycleMonthly}</button>
                </div>
              </div>
              <p className="ld-mono" style={{ fontSize: 28, fontWeight: 800, margin: "16px 0 4px" }}>
                {formatUsd(est.annualTotalUsd)} <span style={{ fontSize: 14, fontWeight: 500, color: "var(--muted)" }}>/ yr</span>
              </p>
              <p className="ld-muted" style={{ margin: "0 0 8px" }}>{est.bracketNote}</p>
              <p className="ld-muted" style={{ margin: 0 }}>{vp.freeTierNote}</p>
              <p className="ld-muted" style={{ margin: "6px 0 0" }}>{vp.scaleNote}</p>
            </div>
          )}

          <p className="ld-disclaimer">{t.detailDisclaimer}</p>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="ld-section">
          <h2>{t.relatedTools}</h2>
          <div className="ld-grid-3">
            {related.map((r) => (
              <Link key={r.slug} to="/$" params={{ _splat: `tools/${r.slug}` }} className="ld-card">
                <div className="ld-ident">
                  <ToolLogo item={r} size={32} />
                  <div>
                    <h3 style={{ margin: 0 }}>{r.name}</h3>
                    <p style={{ margin: 0, fontSize: 13 }}>{r.verifiedPrice ? r.verifiedPrice.planName : t.unreviewed}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function Compare({
  locale,
  pairs,
  pairSlug,
}: {
  locale: SiteLocale;
  pairs: ComparisonPair[];
  pairSlug: string;
}) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [stepIdx, setStepIdx] = useState(4);
  const [sends, setSends] = useState(4);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const subs = SLIDER_STEPS[stepIdx] ?? 10000;

  const activePair = pairs.find((p) => p.slug === pairSlug) ?? null;
  const pickSlugs = useMemo(() => {
    if (activePair) return [activePair.a, activePair.b];
    if (typeof window !== "undefined") {
      const pick = new URLSearchParams(window.location.search).get("pick");
      if (pick) {
        const list = pick.split(",").filter((s) => items.some((i) => i.slug === s)).slice(0, 3);
        if (list.length >= 2) return list;
      }
    }
    return ["klaviyo", "brevo"];
  }, [activePair]);

  const compared = pickSlugs
    .map((s) => items.find((i) => i.slug === s))
    .filter((x): x is EspItem => Boolean(x));

  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>
        {activePair ? activePair.title : t.comparePageTitle}
      </h1>
      <p className="ld-lead">{activePair ? activePair.angle : t.comparePageSub}</p>

      <section className="ld-stage ld-mt">
        <div className="ld-stage-top">
          <div>
            <p className="ld-stage-label">{t.stageSubscribers}</p>
            <div className="ld-stage-readout ld-mono">{subs.toLocaleString("en-US")}</div>
          </div>
          <div className="ld-seg-dark">
            <button type="button" className={cycle === "annual" ? "is-on" : ""} onClick={() => setCycle("annual")}>{t.cycleAnnual}</button>
            <button type="button" className={cycle === "monthly" ? "is-on" : ""} onClick={() => setCycle("monthly")}>{t.cycleMonthly}</button>
          </div>
        </div>
        <div className="ld-slider-wrap">
          <input type="range" className="ld-slider" min={0} max={SLIDER_STEPS.length - 1} step={1} value={stepIdx} onChange={(e) => setStepIdx(Number(e.target.value))} />
        </div>
        <div className="ld-seg-dark">
          {SEND_CADENCES.map((c) => (
            <button key={c.sends} type="button" className={sends === c.sends ? "is-on" : ""} onClick={() => setSends(c.sends)}>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      <div className="ld-table-wrap">
        <h3>{isZh ? "并排费用与计费差异" : "Side-by-side estimate"}</h3>
        <table>
          <thead>
            <tr>
              <th>{t.colTool}</th>
              <th>{t.colBasis}</th>
              <th>{t.detailPlan}</th>
              <th>{isZh ? "月费" : "Monthly"}</th>
              <th>{t.colTotal}</th>
              <th>{t.colPer1k}</th>
            </tr>
          </thead>
          <tbody>
            {compared.map((item) => {
              const est = estimateEspCost(item, subs, sends, cycle);
              return (
                <tr key={item.slug}>
                  <td><strong>{item.name}</strong></td>
                  <td>{est ? t[basisLabelKey(est.basis)] : "—"}</td>
                  <td>{item.verifiedPrice ? item.verifiedPrice.planName : t.unreviewed}</td>
                  <td className="ld-mono">{est ? formatUsd(est.monthlyUsd) : "—"}</td>
                  <td className="ld-mono" style={{ fontWeight: 700 }}>{est ? formatUsd(est.annualTotalUsd) : "—"}</td>
                  <td className="ld-mono">{est ? formatUsd(est.per1kSubsUsd) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="ld-disclaimer">{t.detailDisclaimer}</p>

      <section className="ld-section">
        <h2>{t.compareFeatured}</h2>
        <div className="ld-grid-3">
          {pairs.map((p) => (
            <Link key={p.slug} to="/$" params={{ _splat: `compare/${p.slug}` }} className="ld-card">
              <h3>{p.title}</h3>
              <p>{p.angle}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

export function CliffIndex({
  locale,
  scenarios,
  focusSlug,
}: {
  locale: SiteLocale;
  scenarios: CliffScenario[];
  focusSlug: string;
}) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const focus = scenarios.find((s) => s.slug === focusSlug) ?? null;

  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>
        {focus ? focus.title : t.cliffPageTitle}
      </h1>
      <p className="ld-lead">{focus ? focus.note : t.cliffPageSub}</p>

      {focus && (() => {
        const a = items.find((i) => i.slug === focus.toolA);
        const b = items.find((i) => i.slug === focus.toolB);
        if (!a || !b) return null;
        const a1 = estimateEspCost(a, focus.subscribersFrom, focus.sendsPerMonth, focus.billingCycle);
        const a2 = estimateEspCost(a, focus.subscribersTo, focus.sendsPerMonth, focus.billingCycle);
        const b1 = estimateEspCost(b, focus.subscribersFrom, focus.sendsPerMonth, focus.billingCycle);
        const b2 = estimateEspCost(b, focus.subscribersTo, focus.sendsPerMonth, focus.billingCycle);
        return (
          <div className="ld-table-wrap ld-mt">
            <h3>
              {focus.subscribersFrom.toLocaleString("en-US")} → {focus.subscribersTo.toLocaleString("en-US")}{" "}
              {isZh ? "活跃订阅者" : "subs"} · {focus.sendsPerMonth}×/mo · {focus.billingCycle}
            </h3>
            <table>
              <thead>
                <tr>
                  <th>{t.colTool}</th>
                  <th>{isZh ? "变化前年费" : "Before / yr"}</th>
                  <th>{isZh ? "变化后年费" : "After / yr"}</th>
                  <th>{isZh ? "年度差额" : "Delta / yr"}</th>
                </tr>
              </thead>
              <tbody className="ld-mono">
                {[
                  [a, a1, a2],
                  [b, b1, b2],
                ].map(([tool, e1, e2]) => {
                  const item = tool as EspItem;
                  const fromV = (e1 as ReturnType<typeof estimateEspCost>)?.annualTotalUsd ?? 0;
                  const toV = (e2 as ReturnType<typeof estimateEspCost>)?.annualTotalUsd ?? 0;
                  return (
                    <tr key={item.slug}>
                      <td><strong style={{ fontFamily: "inherit" }}>{item.name}</strong></td>
                      <td>{formatUsd(fromV)}</td>
                      <td>{formatUsd(toV)}</td>
                      <td style={{ fontWeight: 700 }}>{toV >= fromV ? "+" : ""}{formatUsd(toV - fromV)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })()}

      <section className="ld-section">
        <div className="ld-grid-3">
          {scenarios.map((s) => {
            const a = items.find((i) => i.slug === s.toolA);
            const b = items.find((i) => i.slug === s.toolB);
            const ea = a ? estimateEspCost(a, s.subscribersTo, s.sendsPerMonth, s.billingCycle) : null;
            const eb = b ? estimateEspCost(b, s.subscribersTo, s.sendsPerMonth, s.billingCycle) : null;
            return (
              <Link key={s.slug} to="/$" params={{ _splat: `budget/${s.slug}` }} className="ld-card">
                <h3>{s.title}</h3>
                <p>{s.note}</p>
                {ea && eb && (
                  <p className="ld-mono" style={{ marginTop: 10, fontSize: 12, color: "var(--indigo)" }}>
                    {a?.name}: {formatUsd(ea.annualTotalUsd)}/yr · {b?.name}: {formatUsd(eb.annualTotalUsd)}/yr
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </section>
      <p className="ld-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}
