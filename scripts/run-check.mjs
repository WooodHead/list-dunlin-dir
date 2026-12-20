import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const mode = process.argv[2] || "verify";
const runner = fileURLToPath(new URL("../../directory-sites-docs/shared/site-verify-runner.mjs", import.meta.url));
const pw = fileURLToPath(new URL("../node_modules/playwright-core", import.meta.url));
const origin = process.env.SITE_ORIGIN || "https://listdunlin.windseed.app";

const opts =
  mode === "integration"
    ? ["--search-term", "Brevo", "--card-selector", "article.ld-row", "--compare-btn", "Compare", "--compare-bar", "Compare", "--extra-route", "/tools/brevo", "--notfound-link", "Return to directory", "--playwright-path", pw]
    : ["--product-id", "list-dunlin-dir", "--brand", "ListDunlin", "--routes", "/,/zh,/ja,/de,/compare,/compare/klaviyo-vs-brevo,/budget,/budget/brevo-20k-vs-klaviyo-20k,/guides,/guides/esp-pricing-models-2026,/pricing,/export,/submit,/account,/privacy,/terms,/refund,/media-credits,/tools/klaviyo,/tools/brevo,/tools/mailerlite,/tools/listmonk"];

const result = spawnSync(process.execPath, [runner, mode, "--origin", origin, ...opts, ...process.argv.slice(3)], { stdio: "inherit" });
process.exit(result.status ?? 1);
