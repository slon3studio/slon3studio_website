// Every page in sitemap.xml loads cleanly: right status, language, one h1, no JS errors,
// no broken images or local assets, and no sideways scrolling.
import { test, expect } from "@playwright/test";
import { brokenImages, guardNetwork, horizontalOverflow, htmlFiles, scrollThrough, sitemapPaths, watchPage } from "../helpers/site";

const paths = sitemapPaths();

test.describe("every sitemap page", () => {
  for (const path of paths) {
    test(`loads cleanly: ${path}`, async ({ page, context, baseURL }) => {
      await guardNetwork(context);
      const issues = watchPage(page, baseURL!);
      const res = await page.goto(path, { waitUntil: "load" });
      expect(res?.status(), "HTTP status").toBe(200);

      await expect(page.locator("html")).toHaveAttribute("lang", path.startsWith("/sl/") ? "sl" : "en");
      expect((await page.title()).trim().length, "has a <title>").toBeGreaterThan(10);
      await expect(page.locator("h1"), "exactly one h1").toHaveCount(1);
      await expect(page.locator("header.site-header")).toBeVisible();
      await expect(page.locator("footer.site-footer")).toBeAttached();

      await scrollThrough(page);
      expect(await brokenImages(page), "broken images").toEqual([]);
      expect(await horizontalOverflow(page), "horizontal overflow (px)").toBeLessThanOrEqual(1);

      await page.waitForLoadState("networkidle").catch(() => {});
      expect(issues.pageErrors, "uncaught JS errors").toEqual([]);
      expect(issues.console, "console errors").toEqual([]);
      expect(issues.failed, "failed local requests").toEqual([]);
      expect(issues.badStatus, "local requests with 4xx/5xx").toEqual([]);
    });
  }
});

test("unknown URL serves the branded 404 page with status 404", async ({ page, context }) => {
  await guardNetwork(context);
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

test("every real page is listed in sitemap.xml, and no redirect stub is", async () => {
  test.skip(test.info().project.name !== "chromium-desktop", "file check, run once");
  const listed = new Set(paths);
  const files = htmlFiles();
  const missing = files.filter((f) => !f.redirect && f.path !== "/404" && !listed.has(f.path)).map((f) => f.file);
  const stubsListed = files.filter((f) => f.redirect && listed.has(f.path)).map((f) => f.file);
  expect(missing, "real pages missing from sitemap.xml").toEqual([]);
  expect(stubsListed, "redirect stubs listed in sitemap.xml").toEqual([]);
});
