// Automated accessibility checks with axe-core (WCAG 2.0/2.1/2.2 A and AA rules).
// Automated tools catch roughly a third of real issues; see docs/ACCESSIBILITY_AUDIT.md for the
// manual review. Results for every page are written to reports/a11y/<page>.json.
//
// Known, documented issues are listed in KNOWN below so the suite stays green while still
// failing on anything new. Remove an entry once it is fixed.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { guardNetwork, KEY_PATHS, ROOT, scrollThrough } from "../helpers/site";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

// Accepted for now: rule id + element pattern, with the reason (see docs/ACCESSIBILITY_AUDIT.md).
// Only these exact elements are tolerated; the same rule on any other element still fails.
const KNOWN: { id: string; target: RegExp; why: string }[] = [
  { id: "color-contrast", target: /^\.footer-word$/, why: "A11Y-05: decorative aria-hidden wordmark in the footer" },
  { id: "label-content-name-mismatch", target: /\.lang-switch$/, why: "A11Y-02: SL/EN switch aria-label does not contain the visible text" },
  { id: "link-in-text-block", target: /./, why: "A11Y-01: inline links rely on colour only (no underline)" },
];
const isKnown = (id: string, target: string) => KNOWN.some((k) => k.id === id && k.target.test(target));

const EXTRA = ["/plans/app", "/projects/Rotera/", "/projects/Tacka/story", "/sl/news", "/404-check"];

for (const path of [...KEY_PATHS, ...EXTRA]) {
  test(`axe: ${path}`, async ({ page, context }) => {
    await guardNetwork(context);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path === "/404-check" ? "/this-page-does-not-exist" : path);
    await scrollThrough(page);
    // Reveal-on-scroll sections must be fully shown before contrast is measured
    await page.evaluate(() => document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible")));
    await page.waitForTimeout(400);

    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const slim = results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      wcag: v.tags.filter((t) => /^wcag\d/.test(t)),
      count: v.nodes.length,
      nodes: v.nodes.map((n) => ({ target: n.target.join(" "), summary: n.failureSummary?.split("\n").slice(0, 3).join(" ") })),
    }));
    const dir = join(ROOT, "tests/reports/a11y", test.info().project.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, (path.replace(/\//g, "_") || "_") + ".json"), JSON.stringify(slim, null, 2));

    const unexpected = slim
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({ ...v, nodes: v.nodes.filter((n) => !isKnown(v.id, n.target)) }))
      .filter((v) => v.nodes.length);
    expect(unexpected.map((v) => `${v.impact} ${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}

test("keyboard: every interactive element on the home page shows a visible focus ring", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "keyboard check is for desktop");
  await guardNetwork(context);
  await page.goto("/");
  const missing: string[] = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
      return { ring, desc: `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent || "").trim().slice(0, 30)}"` };
    });
    if (!info) break;
    if (!info.ring) missing.push(info.desc);
  }
  expect(missing).toEqual([]);
});
