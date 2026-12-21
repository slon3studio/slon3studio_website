// English and Slovenian versions: every page has its twin, the SL/EN switch goes to it, and
// hreflang/canonical tags agree with each other.
import { test, expect } from "@playwright/test";
import { enPaths, guardNetwork, sitemapPaths, slPaths, toEn, toSl } from "../helpers/site";

const all = new Set(sitemapPaths());
// Support, privacy and terms pages are English only by design (they link to the SL app page).
const EN_ONLY = /\/(SupportPage|PrivacyPolicy|TermsOfUse)$/;

test("every English page has a Slovenian twin (except legal/support pages)", () => {
  const missing = enPaths().filter((p) => !EN_ONLY.test(p) && !all.has(toSl(p)));
  expect(missing).toEqual([]);
  const orphans = slPaths().filter((p) => !all.has(toEn(p)));
  expect(orphans).toEqual([]);
});

for (const path of sitemapPaths()) {
  test(`language switch and hreflang: ${path}`, async ({ page, context, baseURL }) => {
    test.skip(test.info().project.name !== "chromium-desktop", "markup check, run once");
    await guardNetwork(context);
    await page.goto(path);
    const isSl = path.startsWith("/sl/");
    const twin = isSl ? toEn(path) : EN_ONLY.test(path) ? toSl(path.replace(EN_ONLY, "/")) : toSl(path);

    // The switch points to the twin (script.js may add .html on localhost)
    const href = await page.locator(".site-nav a.lang-switch").evaluate((a: HTMLAnchorElement) => new URL(a.href).pathname);
    expect(href.replace(/\.html$/, "").replace(/\/index$/, "/")).toBe(twin);

    // Canonical = this page on the live domain
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBe(`https://slon3studio.si${path}`);

    // hreflang: present and reciprocal for pages that exist in both languages
    const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll((els) =>
      Object.fromEntries(els.map((e) => [e.getAttribute("hreflang"), e.getAttribute("href")]))
    );
    if (!EN_ONLY.test(path)) {
      const en = isSl ? toEn(path) : path;
      const sl = isSl ? path : toSl(path);
      expect(alternates.en, "hreflang en").toBe(`https://slon3studio.si${en}`);
      expect(alternates.sl, "hreflang sl").toBe(`https://slon3studio.si${sl}`);
      expect(alternates["x-default"], "hreflang x-default").toBe(`https://slon3studio.si${en}`);
    }
    expect(baseURL).toBeTruthy();
  });
}

test("clicking SL on the home page opens the Slovenian home page and EN brings you back", async ({ page, context, isMobile }) => {
  await guardNetwork(context);
  await page.goto("/");
  if (isMobile) await page.locator(".nav-toggle").click();
  await page.locator(".site-nav a.lang-switch").click();
  await expect(page).toHaveURL(/\/sl\/(index\.html)?$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "sl");
  if (isMobile) await page.locator(".nav-toggle").click();
  await page.locator(".site-nav a.lang-switch").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
