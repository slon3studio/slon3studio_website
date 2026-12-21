// Lighthouse lab audit for key pages, mobile and desktop.
//
//   npm run lighthouse                       -> local dev server (https://127.0.0.1:4173)
//   npm run lighthouse -- https://slon3studio.si   -> the live site (read-only page loads)
//
// Writes tests/reports/lighthouse/<target>/<form>-<page>.html and summary.json.
// Analytics (GoatCounter) and form endpoints are blocked so audits never count as visits.
// Note: the local server has no compression or CDN caching, so transfer sizes and
// "text compression" results are only meaningful against the live site.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const target = process.argv[2] || "https://127.0.0.1:4173";
const isLocal = /127\.0\.0\.1|localhost/.test(target);
const PAGES = (process.env.LH_PAGES || "/,/services,/projects/PayDay/,/contact,/sl/").split(",");
const FORMS = (process.env.LH_FORMS || "mobile,desktop").split(",");

let server;
if (isLocal) {
  server = spawn("node", [join(ROOT, "tests/server.mjs"), new URL(target).port || "4173"], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 1200));
}

const chrome = await chromeLauncher.launch({
  chromeFlags: ["--headless=new", "--no-sandbox", ...(isLocal ? ["--ignore-certificate-errors"] : [])],
});

const label = isLocal ? "local" : new URL(target).hostname;
const outDir = join(ROOT, "tests/reports/lighthouse", label);
mkdirSync(outDir, { recursive: true });
const summary = [];

try {
  for (const form of FORMS) {
    for (const path of PAGES) {
      const url = target.replace(/\/$/, "") + path;
      const config = form === "desktop" ? (await import("lighthouse/core/config/desktop-config.js")).default : undefined;
      const result = await lighthouse(
        url,
        {
          port: chrome.port,
          output: "html",
          logLevel: "error",
          onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
          blockedUrlPatterns: ["*goatcounter.com*", "*gc.zgo.at*", "*formspree.io*"],
        },
        config
      );
      const lhr = result.lhr;
      const a = lhr.audits;
      const row = {
        page: path,
        form,
        performance: Math.round(lhr.categories.performance.score * 100),
        accessibility: Math.round(lhr.categories.accessibility.score * 100),
        bestPractices: Math.round(lhr.categories["best-practices"].score * 100),
        seo: Math.round(lhr.categories.seo.score * 100),
        FCP: a["first-contentful-paint"].displayValue,
        LCP: a["largest-contentful-paint"].displayValue,
        TBT: a["total-blocking-time"].displayValue,
        CLS: a["cumulative-layout-shift"].displayValue,
        SI: a["speed-index"].displayValue,
        bytes: a["total-byte-weight"].displayValue,
        renderBlocking: (a["render-blocking-resources"]?.details?.items || a["render-blocking-insight"]?.details?.items || []).map((i) => i.url).filter(Boolean),
        lcpElement: a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node?.snippet || a["lcp-breakdown-insight"]?.details?.items?.[0]?.node?.snippet || null,
        failed: Object.values(a)
          .filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== "informative" && x.scoreDisplayMode !== "notApplicable" && x.scoreDisplayMode !== "manual")
          .map((x) => `${x.id}${x.displayValue ? ` (${x.displayValue})` : ""}`),
      };
      summary.push(row);
      writeFileSync(join(outDir, `${form}-${path.replace(/\//g, "_") || "_"}.html`), result.report);
      console.log(`${form.padEnd(7)} ${path.padEnd(22)} P${row.performance} A${row.accessibility} BP${row.bestPractices} SEO${row.seo}  LCP ${row.LCP}  CLS ${row.CLS}  TBT ${row.TBT}`);
    }
  }
} finally {
  writeFileSync(join(outDir, "summary.json"), JSON.stringify({ target, date: new Date().toISOString(), summary }, null, 2));
  await chrome.kill();
  if (server) server.kill();
}
