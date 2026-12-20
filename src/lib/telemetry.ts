import { isProdHumanBrowser } from "./shared-kit/bot-and-behavior";

const GA_ID = "G-L2ZKRC9SKG";
const CLARITY_ID = "wder27n1t7";
const VISITOR_KEY = "ld_visitor_id";

function isProdHost() {
  return isProdHumanBrowser("listdunlin.windseed.app");
}

export function getVisitorId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

export function trackEvent(
  eventName:
    | "directory_visit"
    | "tool_opened"
    | "price_opened"
    | "search_used"
    | "compare_added"
    | "compare_opened"
    | "sample_download"
    | "export_download"
    | "checkout_started"
    | "vendor_submitted"
    | "claim_clicked"
    | "feedback_sent"
    | "pricing_view"
    | "budget_changed"
    | "budget_saved",
  targetSlug = "",
) {
  if (typeof window === "undefined" || !isProdHost()) return;
  const entryPoint = window.location.pathname.slice(0, 160) || "/";
  const payload = {
    eventName,
    targetSlug: targetSlug.replace(/[^a-z0-9_-]/gi, "").slice(0, 96),
    entryPoint: /^\/[a-zA-Z0-9/_-]{0,165}$/.test(entryPoint) ? entryPoint : "/",
    visitorId: getVisitorId(),
  };
  try {
    fetch("/api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {}
  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void;
    posthog?: { capture?: (e: string, p?: Record<string, unknown>) => void };
  };
  if (typeof w.gtag === "function") {
    w.gtag("event", eventName, { target_slug: payload.targetSlug, page_path: entryPoint });
  }
  if (typeof w.posthog?.capture === "function") {
    w.posthog.capture(eventName, { target_slug: payload.targetSlug, product: "list-dunlin-dir" });
  }
}

export function initTelemetry() {
  if (!isProdHost() || typeof document === "undefined") return;
  if (document.getElementById("ld-ga4")) return;
  const w = window as unknown as {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  };
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID, { anonymize_ip: true });
  const ga = document.createElement("script");
  ga.id = "ld-ga4";
  ga.async = true;
  ga.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(ga);

  if (!w.clarity) {
    const fn = function clarity() {
      (fn.q = fn.q || []).push(arguments);
    } as ((...args: unknown[]) => void) & { q?: unknown[] };
    w.clarity = fn;
  }
  const cl = document.createElement("script");
  cl.async = true;
  cl.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
  document.head.appendChild(cl);
}
