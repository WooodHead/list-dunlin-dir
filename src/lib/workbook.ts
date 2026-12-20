import { items, pricedItems, estimateEspCost, type BillingCycle } from "./catalog";
import { buildXlsxBytes, type Cell, type Sheet } from "./xlsx";

export interface WorkbookOptions {
  sampleOnly: boolean;
  subscribers: number;
  sendsPerMonth: number;
  billingCycle: BillingCycle;
}

const SAMPLE_SLUGS = [
  "klaviyo",
  "mailchimp",
  "mailerlite",
  "brevo",
  "emailoctopus",
  "activecampaign",
  "flodesk",
  "bento",
  "mailcoach",
  "listmonk",
];

function hdr(values: string[]): Cell[] {
  return values.map((v) => ({ v, s: 1 }));
}

export function buildEspWorkbook(opts: WorkbookOptions): Uint8Array {
  const subs = Math.min(1_000_000, Math.max(100, Math.round(Number.isFinite(opts.subscribers) ? opts.subscribers : 10000)));
  const sends = Math.min(60, Math.max(1, Math.round(Number.isFinite(opts.sendsPerMonth) ? opts.sendsPerMonth : 4)));
  const cycle: BillingCycle = opts.billingCycle === "monthly" ? "monthly" : "annual";

  const selected = opts.sampleOnly
    ? SAMPLE_SLUGS.map((slug) => pricedItems.find((i) => i.slug === slug)).filter((x): x is (typeof pricedItems)[number] => Boolean(x))
    : pricedItems;

  const inputsSheet: Sheet = {
    name: "Inputs",
    widths: [34, 22, 46],
    rows: [
      hdr(["Parameter", "Value", "Notes"]),
      [{ v: "Workbook Scope" }, { v: opts.sampleOnly ? "Sample (10 ESPs)" : `Full (${pricedItems.length} verified models)` }, { v: "ListDunlin verified 2026-12-20" }],
      [{ v: "Budget Date" }, { v: "2026-12-20" }, { v: "Internal software budgeting only" }],
      [{ v: "Active Subscribers" }, { v: subs, s: 4 }, { v: "Edit this cell to recalculate sheets" }],
      [{ v: "Campaign Sends / Month" }, { v: sends, s: 4 }, { v: "Average blasts sent per active subscriber" }],
      [{ v: "Billing Cycle" }, { v: cycle }, { v: "annual or monthly" }],
      [{ v: "Estimated Monthly Emails" }, { f: "B4*B5", v: subs * sends, s: 4 }, { v: "Derived: Subscribers × Sends/mo" }],
      [{ v: "Important Notice" }, { v: "Estimates only" }, { v: "Excludes taxes, SMS credits, dedicated IPs, and hosting labor. Written vendor quotes govern." }],
    ],
  };

  const rateRows: Cell[][] = [
    hdr(["Platform", "Category", "Billing Basis", "Scaling Mode", "Base Monthly ($)", "Monthly Est. ($)", "Annual Est. ($)", "$ / 1k Subs", "Published Source"]),
  ];

  selected.forEach((item, idx) => {
    const vp = item.verifiedPrice!;
    const est = estimateEspCost(item, subs, sends, cycle)!;
    const r = idx + 2;
    const baseRate = cycle === "annual" ? vp.annualMonthlyUsd : vp.monthlyUsd;

    let monthlyFormula = `${baseRate}`;
    if (vp.basis === "free-oss") {
      monthlyFormula = "0";
    } else if (vp.basis === "flat-unlimited") {
      monthlyFormula = `E${r}`;
    } else if (vp.basis === "send-metered") {
      monthlyFormula = `ROUND(E${r}+MAX(0,Inputs!$B$7-${vp.baseEmails})*0.002,2)`;
    } else if (vp.basis === "active-metered") {
      monthlyFormula = `ROUND(E${r}+MAX(0,MIN(Inputs!$B$4,50000)-5000)*0.01+MAX(0,MIN(Inputs!$B$4,250000)-50000)*0.009+MAX(0,Inputs!$B$4-250000)*0.008,2)`;
    } else if (vp.basis === "send-tier") {
      monthlyFormula = `ROUND(E${r}*POWER(MAX(1,Inputs!$B$7/${Math.max(vp.baseEmails, 1)}),0.62),2)`;
    } else {
      const cap = vp.sendCapMultiplier;
      const uplift = cap > 0 ? `*(1+MAX(0,Inputs!$B$5-${cap})*0.05)` : "";
      monthlyFormula = `ROUND(E${r}*POWER(MAX(1,Inputs!$B$4/${Math.max(vp.baseSubs, 500)}),0.72)${uplift},2)`;
    }

    rateRows.push([
      { v: item.name },
      { v: item.category },
      { v: vp.basis },
      { v: vp.exactScaling ? "Exact formula" : "Est. from base" },
      { v: baseRate, s: 2 },
      { f: monthlyFormula, v: est.monthlyUsd, s: 2 },
      { f: `ROUND(F${r}*12,2)`, v: est.annualTotalUsd, s: 3 },
      { f: `ROUND(F${r}/MAX(Inputs!$B$4/1000,0.5),2)`, v: est.per1kSubsUsd, s: 2 },
      { v: vp.priceSourceUrl },
    ]);
  });

  const rateSheet: Sheet = {
    name: "ESP Rate Comparison",
    widths: [20, 22, 16, 16, 16, 16, 16, 14, 38],
    rows: rateRows,
  };

  const tiers = [1000, 5000, 10000, 25000, 50000, 100000, 200000];
  const cliffRows: Cell[][] = [
    hdr(["Platform", "Basis", ...tiers.map((t) => `${(t / 1000).toLocaleString()}k / yr ($)`)]),
  ];
  selected.forEach((item) => {
    const vp = item.verifiedPrice!;
    cliffRows.push([
      { v: item.name },
      { v: vp.basis },
      ...tiers.map((t) => ({
        v: estimateEspCost(item, t, sends, cycle)!.annualTotalUsd,
        s: 2,
      })),
    ]);
  });

  const cliffSheet: Sheet = {
    name: "Subscriber & Send Cliffs",
    widths: [20, 16, ...tiers.map(() => 14)],
    rows: cliffRows,
  };

  const dirList = opts.sampleOnly ? items.slice(0, 25) : items;
  const dirRows: Cell[][] = [
    hdr(["Platform", "Category", "Pricing Status", "Open Source", "Website", "Pricing URL"]),
    ...dirList.map((i) => [
      { v: i.name },
      { v: i.category },
      { v: i.verifiedPrice ? (i.verifiedPrice.exactScaling ? "Exact published" : "Verified entry") : "Quote required" },
      { v: i.isOss ? "Yes" : "No" },
      { v: i.url },
      { v: i.pricingUrl },
    ]),
  ];

  const dirSheet: Sheet = {
    name: "Full Directory",
    widths: [22, 22, 18, 12, 34, 38],
    rows: dirRows,
  };

  const rfpSheet: Sheet = {
    name: "Deliverability & RFP Scorecard",
    widths: [30, 16, 14, 14, 14, 38],
    rows: [
      hdr(["Evaluation Criterion", "Weight (%)", "Vendor A (1-5)", "Vendor B (1-5)", "Vendor C (1-5)", "Procurement Check"]),
      [{ v: "SPF / DKIM / DMARC setup" }, { v: 20 }, { v: 4 }, { v: 4 }, { v: 4 }, { v: "Custom sending domain & aligned return-path" }],
      [{ v: "Inactive subscriber suppression" }, { v: 20 }, { v: 4 }, { v: 4 }, { v: 4 }, { v: "Avoid paying for unengaged contacts" }],
      [{ v: "Annual cost at 2× list size" }, { v: 20 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Model growth cliff before annual lock-in" }],
      [{ v: "Over-limit & send-cap policy" }, { v: 15 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Auto-upgrade vs hard stop vs overage fee" }],
      [{ v: "Dedicated IP & warmup fees" }, { v: 10 }, { v: 3 }, { v: 3 }, { v: 4 }, { v: "Confirm add-on price above 100k/mo" }],
      [{ v: "Data export & sunsetting" }, { v: 10 }, { v: 4 }, { v: 4 }, { v: 5 }, { v: "CSV export of consent timestamps & tags" }],
      [{ v: "Security & SSO / seats" }, { v: 5 }, { v: 3 }, { v: 4 }, { v: 4 }, { v: "Seat caps and MFA requirements" }],
      [
        { v: "Weighted Score (/5.0)", s: 4 },
        { f: "SUM(B2:B8)", v: 100, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,C2:C8)/100,2)", v: 3.55, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,D2:D8)/100,2)", v: 3.9, s: 4 },
        { f: "ROUND(SUMPRODUCT(B2:B8,E2:E8)/100,2)", v: 4.1, s: 4 },
        { v: "Higher score indicates stronger RFP fit" },
      ],
    ],
  };

  return buildXlsxBytes([inputsSheet, rateSheet, cliffSheet, dirSheet, rfpSheet]);
}
