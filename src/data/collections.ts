import { items } from "../lib/catalog";
import type { BillingCycle } from "../lib/catalog";

export interface ComparisonPair {
  slug: string;
  a: string;
  b: string;
  title: string;
  angle: string;
}

export interface CliffScenario {
  slug: string;
  title: string;
  subscribersFrom: number;
  subscribersTo: number;
  sendsPerMonth: number;
  billingCycle: BillingCycle;
  toolA: string;
  toolB: string;
  note: string;
}

export interface GuideMeta {
  slug: string;
  title: string;
  titleZh: string;
  summary: string;
  summaryZh: string;
  readMinutes: number;
  updatedAt: string;
}

const rawPairs: Array<[string, string, string]> = [
  ["klaviyo", "brevo", "Subscriber billing vs unlimited-contact send tiers"],
  ["klaviyo", "omnisend", "Ecommerce ESP workflows and base pricing"],
  ["klaviyo", "drip", "Ecommerce automation vs simpler list pricing"],
  ["mailchimp", "mailerlite", "Classic SMB suites and annual list growth"],
  ["mailchimp", "brevo", "Contact caps vs monthly email send volume"],
  ["mailchimp", "emailoctopus", "High-list newsletters with lower base fees"],
  ["mailchimp", "moosend", "Unlimited sends vs contact-tier markups"],
  ["mailchimp", "sender", "Free-tier limits and SMB entry pricing"],
  ["mailerlite", "emailoctopus", "Lightweight newsletter suites compared"],
  ["mailerlite", "sender", "Budget-friendly annual plans side by side"],
  ["mailerlite", "aweber", "Creator automation and send-cap multipliers"],
  ["brevo", "mailjet", "Two send-volume ESPs with unlimited contacts"],
  ["brevo", "mailcoach", "Bundled send tiers vs pure pay-per-send"],
  ["flodesk", "beehiiv", "Flat unlimited email rate vs creator growth tiers"],
  ["flodesk", "ghost-pro", "Design-led flat rate vs member-tiered publishing"],
  ["flodesk", "mailerlite", "When flat $38/mo beats tiered billing"],
  ["activecampaign", "getresponse", "Automation depth vs unlimited send caps"],
  ["activecampaign", "drip", "B2B + SMB workflows vs ecommerce automation"],
  ["activecampaign", "bento", "Traditional tiers vs active-user metered billing"],
  ["beehiiv", "ghost-pro", "Monetized newsletters and owned publishing"],
  ["loops", "bento", "SaaS lifecycle email billing models"],
  ["loops", "mailcoach", "Startup active lists vs send-based billing"],
  ["elastic-email", "brevo", "High-frequency send allowances compared"],
  ["mailcoach", "activecampaign", "Send-only pricing vs full automation suite"],
  ["listmonk", "mailchimp", "Self-hosted $0 license vs managed SMB pricing"],
  ["mautic", "activecampaign", "Open-source automation vs commercial tiers"],
  ["keila", "emailoctopus", "Self-hosted newsletters vs low-cost cloud"],
  ["novamail", "brevo", "BillionMail self-hosted vs managed send tiers"],
];

export const comparisonPairs: ComparisonPair[] = rawPairs
  .filter(([a, b]) => items.some((i) => i.slug === a) && items.some((i) => i.slug === b))
  .map(([a, b, angle]) => {
    const na = items.find((i) => i.slug === a)!.name;
    const nb = items.find((i) => i.slug === b)!.name;
    return { slug: `${a}-vs-${b}`, a, b, title: `${na} vs ${nb}`, angle };
  });

const rawScenarios: CliffScenario[] = [
  { slug: "klaviyo-5k-to-10k", title: "Ecommerce store doubling 5k to 10k profiles", subscribersFrom: 5000, subscribersTo: 10000, sendsPerMonth: 8, billingCycle: "annual", toolA: "klaviyo", toolB: "omnisend", note: "Weekly + flow cadence at double active profiles." },
  { slug: "brevo-20k-vs-klaviyo-20k", title: "20k list sending 2×/mo: send tier vs profile tier", subscribersFrom: 20000, subscribersTo: 20000, sendsPerMonth: 2, billingCycle: "annual", toolA: "brevo", toolB: "klaviyo", note: "Low-frequency newsletter with a large cold-ish list." },
  { slug: "flodesk-crossover-10k", title: "10k subscriber crossover vs flat $38/mo", subscribersFrom: 5000, subscribersTo: 10000, sendsPerMonth: 4, billingCycle: "annual", toolA: "flodesk", toolB: "mailerlite", note: "Find where flat unlimited email beats tiered lists." },
  { slug: "mailchimp-10k-to-25k", title: "SMB list jump from 10k to 25k contacts", subscribersFrom: 10000, subscribersTo: 25000, sendsPerMonth: 4, billingCycle: "annual", toolA: "mailchimp", toolB: "emailoctopus", note: "Check contact jump vs lighter send budgets." },
  { slug: "mailcoach-25k-monthly-blast", title: "25k archive sent once or twice a month", subscribersFrom: 25000, subscribersTo: 25000, sendsPerMonth: 2, billingCycle: "monthly", toolA: "mailcoach", toolB: "activecampaign", note: "Infrequent digests favor pay-per-send over contact storage." },
  { slug: "mailcoach-daily-25k", title: "25k daily sender: metered sends vs unlimited flat", subscribersFrom: 25000, subscribersTo: 25000, sendsPerMonth: 20, billingCycle: "annual", toolA: "mailcoach", toolB: "flodesk", note: "High send cadence flips the cost winner completely." },
  { slug: "beehiiv-1k-to-15k", title: "Newsletter scaling from 1k to 15k readers", subscribersFrom: 1000, subscribersTo: 15000, sendsPerMonth: 8, billingCycle: "annual", toolA: "beehiiv", toolB: "ghost-pro", note: "Twice-weekly creator newsletter growth check." },
  { slug: "bento-5k-to-25k", title: "SaaS app growing 5k to 25k active users", subscribersFrom: 5000, subscribersTo: 25000, sendsPerMonth: 4, billingCycle: "monthly", toolA: "bento", toolB: "loops", note: "Exact +$0.01/active user above 5,000 on Bento." },
  { slug: "bento-50k-to-100k", title: "Bento bracket break from 50k to 100k", subscribersFrom: 50000, subscribersTo: 100000, sendsPerMonth: 4, billingCycle: "annual", toolA: "bento", toolB: "brevo", note: "Marginal rate drops from $0.01 to $0.009 past 50k." },
  { slug: "activecampaign-1k-to-10k", title: "B2B funnel moving 1k to 10k contacts", subscribersFrom: 1000, subscribersTo: 10000, sendsPerMonth: 4, billingCycle: "annual", toolA: "activecampaign", toolB: "getresponse", note: "Compare 10x send caps vs unlimited campaigns." },
  { slug: "sender-2500-free-cliff", title: "Crossing Sender's 2,500 free subscriber limit", subscribersFrom: 2500, subscribersTo: 5000, sendsPerMonth: 4, billingCycle: "annual", toolA: "sender", toolB: "moosend", note: "First paid jump once you outgrow free quotas." },
  { slug: "emailoctopus-2500-to-15k", title: "Migrating past EmailOctopus free 2,500 subs", subscribersFrom: 2500, subscribersTo: 15000, sendsPerMonth: 4, billingCycle: "annual", toolA: "emailoctopus", toolB: "mailerlite", note: "Budget annual bill before crossing 10k emails/mo." },
  { slug: "mailjet-15k-to-100k-sends", title: "Send-volume jump: 15k to 100k emails/mo", subscribersFrom: 5000, subscribersTo: 25000, sendsPerMonth: 4, billingCycle: "annual", toolA: "mailjet", toolB: "brevo", note: "Unlimited-contact providers compared at 4x cadence." },
  { slug: "drip-2500-to-15k", title: "Drip ecommerce list expanding 2.5k to 15k", subscribersFrom: 2500, subscribersTo: 15000, sendsPerMonth: 8, billingCycle: "annual", toolA: "drip", toolB: "klaviyo", note: "Unlimited email sends vs profile + send billing." },
  { slug: "aweber-500-to-10k", title: "Creator list jumping 500 to 10k on AWeber", subscribersFrom: 500, subscribersTo: 10000, sendsPerMonth: 4, billingCycle: "annual", toolA: "aweber", toolB: "flodesk", note: "10x monthly cap vs flat unlimited sending." },
  { slug: "getresponse-monthly-vs-annual", title: "10k list: GetResponse vs Mailchimp annual", subscribersFrom: 5000, subscribersTo: 10000, sendsPerMonth: 4, billingCycle: "annual", toolA: "getresponse", toolB: "mailchimp", note: "18% annual discount impact on marketing budgets." },
  { slug: "elastic-email-high-cadence", title: "High-frequency 20x/mo promos at 10k subs", subscribersFrom: 10000, subscribersTo: 10000, sendsPerMonth: 20, billingCycle: "monthly", toolA: "elastic-email", toolB: "mailjet", note: "15x cap vs pure send-volume pricing." },
  { slug: "oss-listmonk-50k", title: "Self-hosted listmonk at 50k active readers", subscribersFrom: 50000, subscribersTo: 50000, sendsPerMonth: 4, billingCycle: "annual", toolA: "listmonk", toolB: "mailchimp", note: "$0 software license; factor in VPS & SMTP separately." },
  { slug: "oss-mautic-25k", title: "Open-source Mautic vs ActiveCampaign at 25k", subscribersFrom: 25000, subscribersTo: 25000, sendsPerMonth: 4, billingCycle: "annual", toolA: "mautic", toolB: "activecampaign", note: "Weigh ops labor against managed subscription fees." },
  { slug: "oss-keila-15k", title: "Keila self-hosted vs EmailOctopus at 15k", subscribersFrom: 15000, subscribersTo: 15000, sendsPerMonth: 2, billingCycle: "annual", toolA: "keila", toolB: "emailoctopus", note: "Biweekly digest where ops cost stays light." },
  { slug: "ecommerce-50k-q4", title: "Peak-season 50k ecommerce list sending 12×/mo", subscribersFrom: 50000, subscribersTo: 50000, sendsPerMonth: 12, billingCycle: "monthly", toolA: "klaviyo", toolB: "brevo", note: "Holiday campaign spike stress test." },
  { slug: "newsletter-100k-weekly", title: "100k weekly publication cost check", subscribersFrom: 100000, subscribersTo: 100000, sendsPerMonth: 4, billingCycle: "annual", toolA: "flodesk", toolB: "beehiiv", note: "Compare flat billing vs monetized creator suites." },
  { slug: "saas-10k-onboarding", title: "10k SaaS active users with 8× lifecycle sends", subscribersFrom: 10000, subscribersTo: 10000, sendsPerMonth: 8, billingCycle: "annual", toolA: "loops", toolB: "bento", note: "Active contacts model vs flat growth steps." },
  { slug: "archive-150k-quarterly", title: "150k dormant-heavy list mailed twice a month", subscribersFrom: 150000, subscribersTo: 150000, sendsPerMonth: 2, billingCycle: "annual", toolA: "mailcoach", toolB: "flodesk", note: "Show why list pruning precedes any ESP renewal." },
];

export const cliffScenarios: CliffScenario[] = rawScenarios.filter(
  (s) => items.some((i) => i.slug === s.toolA) && items.some((i) => i.slug === s.toolB),
);

export const guideMetas: GuideMeta[] = [
  {
    slug: "esp-pricing-models-2026",
    title: "ESP Pricing Models in 2026: Subscriber Tiers, Send Volume, and Flat Rates",
    titleZh: "2026 年邮件营销平台计费模式对比：订阅者分档、发信量计费与固定费率",
    summary: "Compare all five email marketing billing models using verified 2026 official pricing pages—and spot hidden SMS, seat, and overage fees.",
    summaryZh: "基于 2026 年官网核实价格，拆解五类邮件营销平台计费方式，排查短信、席位与超额隐性费用。",
    readMinutes: 9,
    updatedAt: "2026-12-20",
  },
  {
    slug: "subscriber-tiers-vs-send-volume-pricing",
    title: "Subscriber Tiers vs Send-Volume Pricing: Finding Your Exact Crossover Point",
    titleZh: "按订阅人数计费还是按发信量计费：找到两类方案的成本交叉点",
    summary: "A practical break-even framework showing when infrequent digests win on Brevo or Mailcoach and when daily blasts win on flat-rate or unlimited plans.",
    summaryZh: "给出清晰的盈亏平衡测算方法，看清低频通讯与高频促销各自更适合哪一类平台。",
    readMinutes: 8,
    updatedAt: "2026-12-20",
  },
  {
    slug: "ecommerce-esp-cost-at-10k-to-100k",
    title: "Email Marketing Budget Benchmarks from 10k to 100k Active Subscribers",
    titleZh: "1 万至 10 万活跃订阅者：电商与内容团队的年度邮件预算参考",
    summary: "Side-by-side budgeting checks for ecommerce stores, SaaS growth teams, and newsletters scaling from 10k toward 100k contacts.",
    summaryZh: "面向电商、软件订阅与内容通讯团队，梳理 1 万至 10 万联系人阶段的预算控制要点。",
    readMinutes: 9,
    updatedAt: "2026-12-20",
  },
  {
    slug: "esp-migration-deliverability-rfp-checklist",
    title: "ESP Migration & Deliverability RFP Checklist Before You Sign Annual Billing",
    titleZh: "签署年付合同前的邮件平台迁移与送达率采购检查清单",
    summary: "Verify authentication, list hygiene, warm-up rules, auto-upgrade clauses, and clean exit exports before committing to an annual ESP plan.",
    summaryZh: "在锁定年付预算前，逐项核查域名认证、列表清洗、新域名放量节奏、自动升档条款与数据导出权限。",
    readMinutes: 10,
    updatedAt: "2026-12-20",
  },
];

export const publicPaths: string[] = [
  "/",
  "/compare",
  "/budget",
  "/guides",
  "/pricing",
  "/submit",
  ...items.map((i) => `/tools/${i.slug}`),
  ...comparisonPairs.map((p) => `/compare/${p.slug}`),
  ...cliffScenarios.map((s) => `/budget/${s.slug}`),
  ...guideMetas.map((g) => `/guides/${g.slug}`),
];
