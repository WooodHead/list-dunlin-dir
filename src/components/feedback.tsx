import { useState } from "react";
import type { SiteLocale } from "../lib/i18n-prefix-seo";
import { labels } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";

export function FeedbackModal({ locale, onClose }: { locale: SiteLocale; onClose: () => void }) {
  const t = labels(locale);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: crypto.randomUUID(), email, message, locale, category: "feature_request", website: "" }),
      });
      if (!res.ok) { setErr("Could not send feedback right now."); return; }
      trackEvent("feedback_sent", "modal");
      setSent(true);
    } catch { setErr("Network error."); }
  }

  return (
    <div className="ld-backdrop" role="dialog" aria-modal="true" aria-label={t.feedbackTitle}>
      <form className="ld-modal" onSubmit={submit}>
        <h2>{t.feedbackTitle}</h2>
        {sent ? (
          <>
            <p>{t.feedbackSent}</p>
            <button type="button" className="ld-btn-outline" onClick={onClose}>OK</button>
          </>
        ) : (
          <>
            <div className="ld-field"><label htmlFor="ld-fb-email">{t.feedbackEmail}</label><input id="ld-fb-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="ld-field"><label htmlFor="ld-fb-msg">{t.feedbackMsg}</label><textarea id="ld-fb-msg" required minLength={5} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
            {err && <p style={{ color: "#b91c1c" }}>{err}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" className="ld-btn-outline" onClick={onClose}>Cancel</button>
              <button type="submit" className="ld-btn-primary">{t.feedbackSend}</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
