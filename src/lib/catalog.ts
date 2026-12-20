import rawCatalog from "../data/catalog.json";

export type PricingBasis =
  | "sub-tier"
  | "send-tier"
  | "flat-unlimited"
  | "send-metered"
  | "active-metered"
  | "free-oss";

export type BillingCycle = "annual" | "monthly";

export interface VerifiedPrice {
  basis: PricingBasis;
  planName: string;
  annualMonthlyUsd: number;
  monthlyUsd: number;
  baseSubs: number;
  baseEmails: number;
  sendCapMultiplier: number;
  freeTierNote: string;
  scaleNote: string;
  exactScaling: boolean;
  priceSourceUrl: string;
}

export interface EspItem {
  slug: string;
  name: string;
  category: string;
  url: string;
  pricingUrl: string;
  summary: string;
  isOss: boolean;
  verifiedAt: string;
  verifiedPrice: VerifiedPrice | null;
}

export const items = rawCatalog as EspItem[];
export const pricedItems = items.filter((i) => i.verifiedPrice !== null);

export const SLIDER_STEPS = [
  500, 1000, 2500, 5000, 10000, 15000, 25000, 50000, 75000, 100000, 150000, 200000,
] as const;

export const SEND_CADENCES = [
  { sends: 2, label: "2× / mo" },
  { sends: 4, label: "4× / mo" },
  { sends: 8, label: "8× / mo" },
  { sends: 20, label: "Daily (~20×)" },
] as const;

export function getLogoPath(slug: string): string {
  return `/media/items/logos/${slug}.png`;
}

export function getPreviewPath(slug: string): string {
  return `/media/items/previews/${slug}.jpg`;
}

export interface CostEstimate {
  monthlyUsd: number;
  annualTotalUsd: number;
  per1kSubsUsd: number;
  emailsMo: number;
  basis: PricingBasis;
  exactScaling: boolean;
  bracketNote: string;
}

/**
 * Transparent ESP budgeting estimator:
 * - Exact published math for Flodesk (flat), Bento (active-user metered),
 *   Mailcoach (send-metered), and open-source self-hosted tools ($0 license).
 * - Entry-verified bracket curve for subscriber-tier and send-tier vendors,
 *   always clearly marked as an internal budgeting estimate.
 */
export function estimateEspCost(
  item: EspItem,
  subscribers: number,
  sendsPerMonth: number,
  cycle: BillingCycle,
): CostEstimate | null {
  const vp = item.verifiedPrice;
  if (!vp) return null;

  const subs = Math.max(100, Math.round(subscribers));
  const sends = Math.max(1, Math.round(sendsPerMonth));
  const emailsMo = subs * sends;

  if (vp.basis === "free-oss") {
    return {
      monthlyUsd: 0,
      annualTotalUsd: 0,
      per1kSubsUsd: 0,
      emailsMo,
      basis: vp.basis,
      exactScaling: true,
      bracketNote: "$0 software license (VPS/SMTP billed separately)",
    };
  }

  if (vp.basis === "flat-unlimited") {
    const m = cycle === "annual" ? vp.annualMonthlyUsd : vp.monthlyUsd;
    return {
      monthlyUsd: round2(m),
      annualTotalUsd: round2(m * 12),
      per1kSubsUsd: round2(m / Math.max(subs / 1000, 0.5)),
      emailsMo,
      basis: vp.basis,
      exactScaling: true,
      bracketNote: `Flat ${cycle} rate — unlimited subscribers & emails`,
    };
  }

  if (vp.basis === "send-metered") {
    // Mailcoach exact published formula: $9.99/mo includes 2,000 emails, +$0.002/extra email.
    const extra = Math.max(0, emailsMo - vp.baseEmails);
    const m = vp.monthlyUsd + extra * 0.002;
    return {
      monthlyUsd: round2(m),
      annualTotalUsd: round2(m * 12),
      per1kSubsUsd: round2(m / Math.max(subs / 1000, 0.5)),
      emailsMo,
      basis: vp.basis,
      exactScaling: true,
      bracketNote: `${formatUsd(vp.monthlyUsd)} base (${vp.baseEmails.toLocaleString()} emails) + $0.002/extra`,
    };
  }

  if (vp.basis === "active-metered") {
    // Bento exact published formula: $29 up to 5k; +$0.01 (5k-50k); +$0.009 (50k-250k); +$0.008 (250k+).
    let m = vp.monthlyUsd;
    if (subs > 5000) {
      const b1 = Math.min(subs, 50000) - 5000;
      m += b1 * 0.01;
    }
    if (subs > 50000) {
      const b2 = Math.min(subs, 250000) - 50000;
      m += b2 * 0.009;
    }
    if (subs > 250000) {
      m += (subs - 250000) * 0.008;
    }
    return {
      monthlyUsd: round2(m),
      annualTotalUsd: round2(m * 12),
      per1kSubsUsd: round2(m / Math.max(subs / 1000, 0.5)),
      emailsMo,
      basis: vp.basis,
      exactScaling: true,
      bracketNote: `Metered active users (${subs.toLocaleString()} active)`,
    };
  }

  const base = cycle === "annual" ? vp.annualMonthlyUsd : vp.monthlyUsd;

  if (vp.basis === "send-tier") {
    // Unlimited contacts; priced by monthly email send tier.
    const ratio = Math.max(1, emailsMo / Math.max(vp.baseEmails, 1));
    const sendMult = ratio <= 1 ? 1 : Math.pow(ratio, 0.62);
    const m = round2(base * sendMult);
    return {
      monthlyUsd: m,
      annualTotalUsd: round2(m * 12),
      per1kSubsUsd: round2(m / Math.max(subs / 1000, 0.5)),
      emailsMo,
      basis: vp.basis,
      exactScaling: false,
      bracketNote: `Est. for ${emailsMo.toLocaleString()} emails/mo (unlimited contacts)`,
    };
  }

  // sub-tier: scales by subscriber bracket; applies send-cap uplift if monthly sends exceed included cap.
  const subRatio = Math.max(1, subs / Math.max(vp.baseSubs, 500));
  const subMult = subRatio <= 1 ? 1 : Math.pow(subRatio, 0.72);
  let m = base * subMult;
  let capNote = `Est. bracket from ${formatUsd(base)}/mo (${vp.baseSubs.toLocaleString()} subs)`;
  if (vp.sendCapMultiplier > 0 && sends > vp.sendCapMultiplier) {
    const uplift = 1 + (sends - vp.sendCapMultiplier) * 0.05;
    m *= uplift;
    capNote = `Est. bracket + send uplift (>${vp.sendCapMultiplier}× cap)`;
  }
  m = round2(m);
  return {
    monthlyUsd: m,
    annualTotalUsd: round2(m * 12),
    per1kSubsUsd: round2(m / Math.max(subs / 1000, 0.5)),
    emailsMo,
    basis: vp.basis,
    exactScaling: false,
    bracketNote: capNote,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`;
  return String(n);
}

export function basisLabelKey(basis: PricingBasis): "basisLabelSub" | "basisLabelSend" | "basisLabelFlat" | "basisLabelOss" {
  switch (basis) {
    case "sub-tier":
    case "active-metered":
      return "basisLabelSub";
    case "send-tier":
    case "send-metered":
      return "basisLabelSend";
    case "flat-unlimited":
      return "basisLabelFlat";
    case "free-oss":
      return "basisLabelOss";
  }
}
