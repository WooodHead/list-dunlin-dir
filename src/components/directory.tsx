import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  items,
  pricedItems,
  SLIDER_STEPS,
  SEND_CADENCES,
  estimateEspCost,
  basisLabelKey,
  formatCompact,
  formatUsd,
  getLogoPath,
  type BillingCycle,
  type EspItem,
} from "../lib/catalog";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { categoryLabel, labels } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";

interface DiscoveredRepo {
  slug: string;
  name: string;
  website: string;
  topic: string;
  stars: number;
  sourceUpdatedAt?: string;
}

const CATEGORIES = [
  "Ecommerce ESP",
  "SMB email marketing",
  "Newsletter platform",
  "Marketing automation",
  "SaaS lifecycle",
  "Send-volume ESP",
  "Creator newsletter",
  "Enterprise ESP",
  "Open source",
] as const;

type BasisFilter = "all" | "sub" | "send" | "flat";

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

export function Directory({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  const [stepIdx, setStepIdx] = useState(4); // 10,000 subscribers
  const [sends, setSends] = useState(4);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [basisFilter, setBasisFilter] = useState<BasisFilter>("all");
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [onlyOss, setOnlyOss] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [discovered, setDiscovered] = useState<DiscoveredRepo[]>([]);

  const subscribers = SLIDER_STEPS[stepIdx] ?? 10000;
  const emailsMo = subscribers * sends;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/discovery/items")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const rows = (d as { items?: DiscoveredRepo[] } | null)?.items;
        if (!cancelled && Array.isArray(rows)) {
          setDiscovered(rows.slice(0, 6));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (onlyPriced && !item.verifiedPrice) return false;
      if (onlyOss && !item.isOss) return false;
      if (basisFilter !== "all") {
        const b = item.verifiedPrice?.basis;
        if (!b) return false;
        if (basisFilter === "sub" && b !== "sub-tier" && b !== "active-metered") return false;
        if (basisFilter === "send" && b !== "send-tier" && b !== "send-metered") return false;
        if (basisFilter === "flat" && b !== "flat-unlimited" && b !== "free-oss") return false;
      }
      if (q) {
        const hay = `${item.name} ${item.category} ${item.summary} ${item.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, onlyPriced, onlyOss, basisFilter, query]);

  const commercialTotals = useMemo(() => {
    return pricedItems
      .filter((i) => !i.isOss)
      .map((i) => estimateEspCost(i, subscribers, sends, cycle)?.annualTotalUsd ?? 0)
      .filter((n) => n > 0)
      .sort((a, b) => a - b);
  }, [subscribers, sends, cycle]);

  const lowestAnnual = commercialTotals[0] ?? 0;
  const medianAnnual = commercialTotals[Math.floor(commercialTotals.length / 2)] ?? 0;

  const toggleSelect = (slug: string) => {
    setSelected((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      trackEvent("compare_added", slug);
      return [...prev, slug];
    });
  };

  const sampleHref = `/api/export/sample?subs=${subscribers}&sends=${sends}&cycle=${cycle}`;
  const compareBase = localizePath("/compare", locale);
  const compareHref = selected.length >= 2 ? `${compareBase}?pick=${selected.join(",")}` : compareBase;

  return (
    <main className="ld-wrap">
      <section className="ld-hero">
        <div>
          <h1>{t.heroTitle}</h1>
          <p className="ld-lead">{t.heroLead}</p>
        </div>
        <div className="ld-hero-cta">
          <a
            href={sampleHref}
            className="ld-btn-outline"
            onClick={() => trackEvent("sample_download", String(subscribers))}
          >
            {t.ctaSample}
          </a>
          <Link to="/$" params={{ _splat: "pricing" }} className="ld-btn-primary">
            {t.ctaPro}
          </Link>
        </div>
      </section>

      <section className="ld-stage" aria-label={t.stageSubscribers}>
        <div className="ld-stage-top">
          <div>
            <p className="ld-stage-label">{t.stageSubscribers}</p>
            <div className="ld-stage-readout ld-mono" data-testid="stage-subs">
              {subscribers.toLocaleString("en-US")}
            </div>
          </div>
          <div className="ld-stage-stats">
            <div>
              <span className="ld-stat-lbl">{t.stageEmailsMo}</span>
              <span className="ld-stat-val ld-mono" data-testid="stage-emails">
                {emailsMo.toLocaleString("en-US")}
              </span>
            </div>
            <div>
              <span className="ld-stat-lbl">{isZh ? "最低年费估算" : "Lowest est. / yr"}</span>
              <span className="ld-stat-val ld-mono">{formatUsd(lowestAnnual)}</span>
            </div>
            <div>
              <span className="ld-stat-lbl">{isZh ? "中位年费估算" : "Median est. / yr"}</span>
              <span className="ld-stat-val ld-mono">{formatUsd(medianAnnual)}</span>
            </div>
          </div>
        </div>

        <div className="ld-slider-wrap">
          <input
            type="range"
            className="ld-slider"
            aria-label={t.stageSubscribers}
            min={0}
            max={SLIDER_STEPS.length - 1}
            step={1}
            value={stepIdx}
            onChange={(e) => {
              setStepIdx(Number(e.target.value));
              trackEvent("budget_changed", String(SLIDER_STEPS[Number(e.target.value)] ?? 10000));
            }}
          />
          <div className="ld-ticks ld-mono" aria-hidden="true">
            {SLIDER_STEPS.filter((_, idx) => idx === 0 || idx === 3 || idx === 4 || idx === 6 || idx === 7 || idx === 9 || idx === 11).map((v) => (
              <span key={v}>{formatCompact(v)}</span>
            ))}
          </div>
        </div>

        <div className="ld-stage-controls">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="ld-stat-lbl" style={{ margin: 0 }}>{t.stageSends}</span>
            <div className="ld-seg-dark" role="group" aria-label={t.stageSends}>
              {SEND_CADENCES.map((c) => (
                <button
                  key={c.sends}
                  type="button"
                  className={sends === c.sends ? "is-on" : ""}
                  aria-pressed={sends === c.sends}
                  onClick={() => {
                    setSends(c.sends);
                    trackEvent("budget_changed", `sends-${c.sends}`);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="ld-seg-dark" role="group" aria-label={t.stageCycle}>
            <button
              type="button"
              className={cycle === "annual" ? "is-on" : ""}
              aria-pressed={cycle === "annual"}
              onClick={() => setCycle("annual")}
            >
              {t.cycleAnnual}
            </button>
            <button
              type="button"
              className={cycle === "monthly" ? "is-on" : ""}
              aria-pressed={cycle === "monthly"}
              onClick={() => setCycle("monthly")}
            >
              {t.cycleMonthly}
            </button>
          </div>
        </div>
      </section>

      <section className="ld-workbench">
        <aside className="ld-rail" aria-label="Filters">
          <div>
            <h2>{t.searchPlaceholder}</h2>
            <input
              type="search"
              className="ld-search"
              placeholder={t.searchPlaceholder}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.length >= 2) trackEvent("search_used", "directory");
              }}
            />
          </div>

          <div>
            <h2>{t.filterBasis}</h2>
            <div className="ld-rail-list">
              {(
                [
                  ["all", t.basisAll],
                  ["sub", t.basisSub],
                  ["send", t.basisSend],
                  ["flat", t.basisFlat],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={`ld-rail-btn ${basisFilter === k ? "is-on" : ""}`}
                  onClick={() => setBasisFilter(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2>{t.detailCategory}</h2>
            <div className="ld-rail-list">
              <button
                type="button"
                className={`ld-rail-btn ${category === "all" ? "is-on" : ""}`}
                onClick={() => setCategory("all")}
              >
                {t.allCategories} ({items.length})
              </button>
              {CATEGORIES.map((cat) => {
                const count = items.filter((i) => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`ld-rail-btn ${category === cat ? "is-on" : ""}`}
                    onClick={() => setCategory(cat)}
                  >
                    {categoryLabel(cat, locale)} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "grid", gap: 8, fontSize: 13 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={onlyPriced} onChange={(e) => setOnlyPriced(e.target.checked)} />
              <span>{t.onlyPriced} ({pricedItems.length})</span>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input type="checkbox" checked={onlyOss} onChange={(e) => setOnlyOss(e.target.checked)} />
              <span>{t.onlyOss}</span>
            </label>
          </div>
        </aside>

        <div>
          <p className="ld-muted" style={{ margin: "0 0 12px" }}>
            {filtered.length} / {items.length} {isZh ? "个平台 · 核实日期 2026-12-20" : "platforms · Verified 2026-12-20"}
          </p>
          <div className="ld-matrix" role="table" aria-label={t.brand}>
            <div className="ld-thead" role="row">
              <span role="columnheader">{t.colTool}</span>
              <span role="columnheader" className="ld-hide-sm">{t.colBasis}</span>
              <span role="columnheader" className="ld-right ld-hide-sm">{t.colPer1k}</span>
              <span role="columnheader" className="ld-right">{t.colTotal}</span>
              <span role="columnheader" className="ld-center">{t.colCompare}</span>
            </div>
            {filtered.map((item) => {
              const est = estimateEspCost(item, subscribers, sends, cycle);
              const checked = selected.includes(item.slug);
              return (
                <article className="ld-row" role="row" key={item.slug}>
                  <div className="ld-ident" role="cell">
                    <ToolLogo item={item} size={32} />
                    <div className="ld-name">
                      <Link
                        to="/$"
                        params={{ _splat: `tools/${item.slug}` }}
                        onClick={() => trackEvent("tool_opened", item.slug)}
                      >
                        {item.name}
                      </Link>
                      <span>{categoryLabel(item.category, locale)}</span>
                    </div>
                  </div>
                  <div className="ld-basis ld-hide-sm" role="cell">
                    {est ? t[basisLabelKey(est.basis)] : categoryLabel(item.category, locale)}
                  </div>
                  <div className="ld-right ld-mono ld-hide-sm" role="cell" style={{ fontSize: 13 }}>
                    {est ? (est.basis === "free-oss" ? "$0" : formatUsd(est.per1kSubsUsd)) : "—"}
                  </div>
                  <div className="ld-right ld-mono" role="cell" style={{ fontWeight: 700 }}>
                    {est ? (est.basis === "free-oss" ? t.freeOss : formatUsd(est.annualTotalUsd)) : (
                      <span className="ld-muted" style={{ fontFamily: "inherit", fontWeight: 500 }}>{t.unreviewed}</span>
                    )}
                  </div>
                  <input
                    type="checkbox"
                    aria-label={`${t.compare} ${item.name}`}
                    checked={checked}
                    onChange={() => toggleSelect(item.slug)}
                  />
                </article>
              );
            })}
          </div>
          <p className="ld-disclaimer">{t.detailDisclaimer}</p>
        </div>
      </section>

      {discovered.length > 0 && (
        <section className="ld-section">
          <h2>{t.ossSectionTitle}</h2>
          <p className="ld-muted" style={{ margin: 0 }}>{t.ossSectionSub}</p>
          <div className="ld-grid-3">
            {discovered.map((repo) => (
              <a
                key={repo.slug}
                href={repo.website}
                target="_blank"
                rel="noopener noreferrer"
                className="ld-card"
              >
                <h3>{repo.name}</h3>
                <p>{repo.topic}</p>
                <p className="ld-mono" style={{ marginTop: 10, fontSize: 12 }}>
                  ★ {repo.stars.toLocaleString("en-US")}{repo.sourceUpdatedAt ? ` · ${repo.sourceUpdatedAt}` : ""}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}

      {selected.length > 0 && (
        <div className="ld-compare-bar" role="status" aria-live="polite">
          <span>
            {selected.length}/3 {t.shortlist}:{" "}
            {selected
              .map((s) => items.find((i) => i.slug === s)?.name ?? s)
              .join(", ")}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button type="button" onClick={() => setSelected([])}>{t.clear}</button>
            <a href={compareHref} onClick={() => trackEvent("compare_opened", selected.join(","))}>
              {t.compare}
            </a>
          </div>
        </div>
      )}
    </main>
  );
}

