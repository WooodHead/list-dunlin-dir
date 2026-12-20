import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { labels } from "../lib/labels";
import { buildWindseedGoogleLoginUrl, createWindseedAccountHook } from "../lib/shared-kit/directory-account-client";
import { trackEvent } from "../lib/telemetry";
import type { GuideMeta } from "../data/collections";

const PROD_ORIGIN = "https://listdunlin.windseed.app";
const useAccount = createWindseedAccountHook("list-dunlin-dir", PROD_ORIGIN);

function loginHref(windseedOrigin: string, path: string, locale: SiteLocale): string {
  const origin = typeof window !== "undefined" ? window.location.origin : PROD_ORIGIN;
  return buildWindseedGoogleLoginUrl("list-dunlin-dir", windseedOrigin, PROD_ORIGIN, `${origin}${localizePath(path, locale)}`);
}

export interface GuideTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface GuideDoc {
  slug: string;
  title: string;
  summary: string;
  updatedAt: string;
  readMinutes: number;
  intro: string;
  sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
  tables: GuideTable[];
  caseStudy: { title: string; summary: string; steps: string[] };
  faqs: Array<{ q: string; a: string }>;
  sources: Array<{ label: string; url: string }>;
}

export function GuidesIndex({ locale, metas }: { locale: SiteLocale; metas: GuideMeta[] }) {
  const t = labels(locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.guidesPageTitle}</h1>
      <p className="ld-lead">{t.guidesPageSub}</p>
      <div className="ld-grid-3 ld-mt" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        {metas.map((g) => (
          <Link key={g.slug} to="/$" params={{ _splat: `guides/${g.slug}` }} className="ld-card">
            <h3>{isZh ? g.titleZh : g.title}</h3>
            <p>{isZh ? g.summaryZh : g.summary}</p>
            <p className="ld-mono" style={{ marginTop: 12, fontSize: 12 }}>
              {g.readMinutes} {t.guidesReadMin} · {g.updatedAt}
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function GuideView({ locale, guide }: { locale: SiteLocale; guide: GuideDoc }) {
  const t = labels(locale);
  return (
    <main className="ld-wrap" style={{ maxWidth: 880 }}>
      <Link to="/$" params={{ _splat: "guides" }} className="ld-back">← {t.guidesBack}</Link>
      <h1 style={{ margin: "0 0 12px", fontSize: "clamp(28px,3.8vw,42px)" }}>{guide.title}</h1>
      <p className="ld-lead">{guide.summary}</p>
      <p className="ld-muted ld-mono" style={{ marginTop: 10 }}>
        {guide.readMinutes} {t.guidesReadMin} · {guide.updatedAt}
      </p>
      <p style={{ marginTop: 24 }}>{guide.intro}</p>

      {guide.sections.map((sec) => (
        <section className="ld-section" key={sec.heading}>
          <h2>{sec.heading}</h2>
          {sec.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          {sec.bullets && sec.bullets.length > 0 && (
            <ul className="ld-list">
              {sec.bullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {guide.tables.length > 0 && (
        <section className="ld-section">
          <h2>{t.keyTables}</h2>
          {guide.tables.map((tbl) => (
            <div className="ld-table-wrap" key={tbl.title}>
              <h3>{tbl.title}</h3>
              <table>
                <thead>
                  <tr>{tbl.headers.map((h) => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {tbl.rows.map((r, ri) => (
                    <tr key={ri}>{r.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      <section className="ld-section ld-case">
        <h2 style={{ marginTop: 0 }}>{guide.caseStudy.title}</h2>
        <p>{guide.caseStudy.summary}</p>
        <ol className="ld-list">
          {guide.caseStudy.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>

      <section className="ld-section">
        <h2>{t.faqTitle}</h2>
        {guide.faqs.map((f) => (
          <div key={f.q} style={{ marginBottom: 18 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{f.q}</h3>
            <p style={{ margin: 0, color: "var(--muted)" }}>{f.a}</p>
          </div>
        ))}
      </section>

      <section className="ld-section">
        <h2>{t.sourcesTitle}</h2>
        <ul className="ld-list">
          {guide.sources.map((src) => (
            <li key={src.url}>
              <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cobalt)" }}>
                {src.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="ld-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function PricingPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startCheckout } = useAccount();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    trackEvent("pricing_view", "pricing");
  }, []);

  // 免前置登录直接发起结账
  const buyPro = async () => {
    setBusy(true);
    setMsg("");
    trackEvent("checkout_started", "pro");
    const res = await startCheckout("pro");
    if (!res.ok) {
      setMsg(res.error ?? "Checkout unavailable right now.");
      setBusy(false);
    }
  };

  const zh = locale === "zh" || locale === "zh-tw";

  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.pricingTitle}</h1>
      <p className="ld-lead">{t.pricingSub}</p>

      <div className="ld-pricing-grid">
        <div className="ld-tier">
          <span className="ld-tier-tag">{t.tierFreeTag}</span>
          <div className="ld-tier-price ld-mono">$0</div>
          <span className="ld-muted">{t.tierFreeSub}</span>
          <ul>
            <li>{t.tierFreeF1}</li>
            <li>{t.tierFreeF2}</li>
            <li>{t.tierFreeF3}</li>
          </ul>
          <a href="/api/export/sample" className="ld-btn-outline" onClick={() => trackEvent("sample_download", "pricing")}>
            {t.tierFreeBtn}
          </a>
        </div>

        <div className="ld-tier ld-tier-pro">
          <span className="ld-tier-tag">{t.tierProTag}</span>
          <div className="ld-tier-price ld-mono">$12</div>
          <span className="ld-muted">{t.tierProSub}</span>
          <ul>
            <li>{t.tierProF1}</li>
            <li>{t.tierProF2}</li>
            <li>{t.tierProF3}</li>
            <li>{t.tierProF4}</li>
          </ul>
          {account.active ? (
            <a href="/api/export/workbook" className="ld-btn-primary" onClick={() => trackEvent("export_download", "pro")}>
              {t.tierProDownloadBtn}
            </a>
          ) : (
            <button type="button" className="ld-btn-primary" disabled={busy} onClick={buyPro}>
              {t.tierProBtn}
            </button>
          )}
        </div>

        <div className="ld-tier">
          <span className="ld-tier-tag">{t.tierVendorTag}</span>
          <div className="ld-tier-price ld-mono">$29</div>
          <span className="ld-muted">{t.tierVendorSub}</span>
          <ul>
            <li>{t.tierVendorF1}</li>
            <li>{t.tierVendorF2}</li>
            <li>{t.tierVendorF3}</li>
          </ul>
          <Link to="/$" params={{ _splat: "submit" }} className="ld-btn-outline">
            {t.tierVendorBtn}
          </Link>
        </div>
      </div>

      {/* 未登录用户保留次级 Google 登录入口，便于已购用户恢复权限 */}
      {!account.loggedIn && (
        <p className="ld-mt" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <span className="ld-muted">
            {zh ? "已有 Pro？使用 Google 登录恢复权限。" : "Already own Pro? Sign in to restore access."}
          </span>
          <a href={loginHref(account.windseedOrigin, "/pricing", locale)} className="ld-btn-outline">
            {t.googleSignIn}
          </a>
        </p>
      )}
      {msg && <p className="ld-mt" role="alert" style={{ color: "#9f1239", fontWeight: 600 }}>{msg}</p>}
      <p className="ld-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function SubmitPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, startCheckout } = useAccount();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [topic, setTopic] = useState("Newsletter platform");
  const [summary, setSummary] = useState("");
  const [tier, setTier] = useState<"standard" | "featured">("standard");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account.loggedIn) {
      window.location.href = loginHref(account.windseedOrigin, "/submit", locale);
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, website, topic, summary, tier, offer: "" }),
      });
      const d = (await r.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string };
      if (!r.ok || !d.ok) {
        setMsg(d.error ?? "Submission failed.");
        return;
      }
      trackEvent("vendor_submitted", tier);
      if (tier === "featured" && d.id) {
        const ck = await startCheckout("featured", d.id);
        if (!ck.ok) setMsg(ck.error ?? "Saved, but checkout could not start.");
        return;
      }
      setMsg("Submitted to the editorial review queue.");
      setName("");
      setWebsite("");
      setSummary("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.submitTitle}</h1>
      <p className="ld-lead">{t.submitSub}</p>

      {!account.loggedIn && (
        <div className="ld-mt">
          <a href={loginHref(account.windseedOrigin, "/submit", locale)} className="ld-btn-primary">{t.googleSignIn}</a>
        </div>
      )}

      <form className="ld-form" onSubmit={onSubmit}>
        <div className="ld-field">
          <label htmlFor="sub-name">{t.submitName}</label>
          <input id="sub-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="ld-field">
          <label htmlFor="sub-web">{t.submitWebsite}</label>
          <input id="sub-web" type="url" required placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
        <div className="ld-field">
          <label htmlFor="sub-topic">{t.submitTopic}</label>
          <input id="sub-topic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div className="ld-field">
          <label htmlFor="sub-sum">{t.submitSummary}</label>
          <textarea id="sub-sum" required minLength={10} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </div>
        <div className="ld-seg-light" role="group">
          <button type="button" className={tier === "standard" ? "is-on" : ""} onClick={() => setTier("standard")}>{t.submitTierFree}</button>
          <button type="button" className={tier === "featured" ? "is-on" : ""} onClick={() => setTier("featured")}>{t.submitTierPaid}</button>
        </div>
        <button type="submit" className="ld-btn-primary" disabled={busy}>{t.submitBtn}</button>
        {msg && <p role="status" style={{ margin: 0, fontWeight: 600 }}>{msg}</p>}
      </form>
    </main>
  );
}

interface PresetRow {
  id: string;
  label: string;
  subscribers: number;
  sends_per_month: number;
  billing_cycle: string;
}

interface SubmissionRow {
  id: string;
  name: string;
  website: string;
  tier: string;
  status: string;
}

export function AccountPage({ locale }: { locale: SiteLocale }) {
  const t = labels(locale);
  const { account, signOut, startCheckout } = useAccount();
  const [presets, setPresets] = useState<PresetRow[]>([]);
  const [subs, setSubs] = useState<SubmissionRow[]>([]);
  const [label, setLabel] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!account.loggedIn) return;
    fetch("/api/presets")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const rows = (d as { items?: PresetRow[] } | null)?.items;
        if (rows) setPresets(rows);
      })
      .catch(() => {});
    fetch("/api/submissions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const rows = (d as { items?: SubmissionRow[] } | null)?.items;
        if (rows) setSubs(rows);
      })
      .catch(() => {});
  }, [account.loggedIn]);

  const savePreset = async (e: FormEvent) => {
    e.preventDefault();
    setMsg("");
    const r = await fetch("/api/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, subscribers: 10000, sendsPerMonth: 4, billingCycle: "annual", slugs: ["klaviyo", "brevo"] }),
    });
    const d = (await r.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string };
    if (!r.ok || !d.ok) {
      setMsg(d.error ?? "Unable to save preset.");
      return;
    }
    trackEvent("budget_saved", "preset");
    setLabel("");
    setPresets((prev) => [{ id: d.id ?? String(Date.now()), label, subscribers: 10000, sends_per_month: 4, billing_cycle: "annual" }, ...prev]);
  };

  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: "clamp(28px,3.6vw,42px)" }}>{t.accountTitle}</h1>
      <p className="ld-lead">{t.accountSub}</p>

      {!account.loggedIn ? (
        <div className="ld-card ld-mt" style={{ maxWidth: 540 }}>
          <p style={{ margin: "0 0 18px" }}>{t.accountSignInHint}</p>
          <a href={loginHref(account.windseedOrigin, "/account", locale)} className="ld-btn-primary">{t.googleSignIn}</a>
        </div>
      ) : (
        <div className="ld-mt" style={{ display: "grid", gap: 24 }}>
          <div className="ld-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <div>
              <strong>{account.email}</strong>
              <p className="ld-muted" style={{ margin: "4px 0 0" }}>
                {account.active ? "Full Workbook unlocked" : "Free sample tier"}
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {account.active ? (
                <a href="/api/export/workbook" className="ld-btn-primary">{t.accountDownloadPro}</a>
              ) : (
                <button
                  type="button"
                  className="ld-btn-primary"
                  onClick={async () => {
                    const res = await startCheckout("pro");
                    if (!res.ok) setMsg(res.error ?? "Checkout unavailable.");
                  }}
                >
                  {t.accountBuyPro}
                </button>
              )}
              <button type="button" className="ld-btn-outline" onClick={() => signOut()}>{t.signOut}</button>
            </div>
          </div>

          <section className="ld-card">
            <h2 style={{ margin: "0 0 10px", fontSize: 18 }}>{t.accountPresets}</h2>
            {account.active && (
              <form onSubmit={savePreset} style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                <input
                  className="ld-search"
                  style={{ maxWidth: 280 }}
                  placeholder={t.accountPresetLabel}
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
                <button type="submit" className="ld-btn-outline">{t.accountSavePreset}</button>
              </form>
            )}
            {presets.length === 0 ? (
              <p className="ld-muted" style={{ margin: 0 }}>{t.accountNoPresets}</p>
            ) : (
              <ul className="ld-list">
                {presets.map((p) => (
                  <li key={p.id}>
                    <strong>{p.label}</strong> — <span className="ld-mono">{p.subscribers.toLocaleString("en-US")}</span> subs · {p.sends_per_month}×/mo ({p.billing_cycle})
                  </li>
                ))}
              </ul>
            )}
            {msg && <p role="alert" style={{ color: "#9f1239", fontWeight: 600 }}>{msg}</p>}
          </section>

          <section className="ld-card">
            <h2 style={{ margin: "0 0 10px", fontSize: 18 }}>{t.accountSubmissions}</h2>
            {subs.length === 0 ? (
              <p className="ld-muted" style={{ margin: 0 }}>{t.accountNoSubs}</p>
            ) : (
              <ul className="ld-list">
                {subs.map((s) => (
                  <li key={s.id}><strong>{s.name}</strong> ({s.tier}) — {s.status}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export function PolicyPage({ locale, kind }: { locale: SiteLocale; kind: "privacy" | "terms" | "refund" }) {
  const t = labels(locale);
  const title = kind === "privacy" ? t.privacyTitle : kind === "terms" ? t.termsTitle : t.refundTitle;
  const body =
    kind === "privacy"
      ? "ListDunlin stores account sessions only when you choose to sign in with Google via Windseed. Anonymous product telemetry excludes personal emails, cookies across domains, and full query strings."
      : kind === "terms"
        ? "All ESP pricing estimates shown on ListDunlin are for internal software budgeting only. They do not constitute legal advice, compliance certification, or binding vendor quotes. Written vendor quotes always govern."
        : "One-time workbook purchases ($12) and vendor priority review fees ($29) are processed by Dodo Payments. If a digital file is corrupted or inaccessible and support cannot fix it within 7 days, contact support for a full refund.";
  return (
    <main className="ld-wrap" style={{ maxWidth: 760 }}>
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 12px", fontSize: 34 }}>{title}</h1>
      <p>{body}</p>
      <p className="ld-disclaimer">{t.detailDisclaimer}</p>
    </main>
  );
}

export function CreditsPage({
  locale,
  rows,
}: {
  locale: SiteLocale;
  rows: Array<{ slug: string; name: string; sourceUrl: string; hasLogo: boolean; previewSource: string }>;
}) {
  const t = labels(locale);
  return (
    <main className="ld-wrap">
      <Link to="/" className="ld-back">← {t.back}</Link>
      <h1 style={{ margin: "0 0 8px", fontSize: 34 }}>{t.creditsTitle}</h1>
      <p className="ld-muted">All logos and homepage preview images belong to their respective owners and are captured locally for identification.</p>
      <div className="ld-table-wrap ld-mt">
        <table>
          <thead>
            <tr>
              <th>{t.colTool}</th>
              <th>{t.detailSource}</th>
              <th>Preview</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td>{r.name}</td>
                <td><a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cobalt)" }}>{r.sourceUrl}</a></td>
                <td>{r.previewSource}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
