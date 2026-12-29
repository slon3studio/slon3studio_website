// Interactive elements: package finder, filters, screenshot gallery and lightbox, promo switch,
// store badges and calls to action.
import { test, expect } from "@playwright/test";
import { guardNetwork } from "../helpers/site";

test.beforeEach(async ({ context }) => {
  await guardNetwork(context);
});

test("package finder: answers change the recommended package", async ({ page }) => {
  await page.goto("/services#finder");
  const finder = page.locator(".finder");
  const visible = () => finder.locator(".fr:not([hidden]) h3");
  await expect(visible()).toHaveText("Business website");

  await finder.locator('.fq[data-q="site"] .fq-opt[data-value="landing"]').click();
  await expect(visible()).toHaveText("Landing page");

  await finder.locator('.fq[data-q="need"] .fq-opt[data-value="app"]').click();
  await expect(finder.locator('.fq[data-q="app"]')).toBeVisible();
  await expect(finder.locator('.fq[data-q="site"]')).toBeHidden();
  await expect(visible()).toHaveText("Mobile app");

  await finder.locator('.fq[data-q="app"] .fq-opt[data-value="custom"]').click();
  await expect(visible()).toHaveText("Custom app");

  await finder.locator('.fq[data-q="care"] .fq-opt[data-value="yes"]').click();
  await expect(finder.locator(".fr:not([hidden]) .fr-care")).toBeVisible();

  await finder.locator('.fq[data-q="need"] .fq-opt[data-value="unsure"]').click();
  await expect(finder.locator('.fq[data-q="care"]')).toBeHidden();
  await expect(finder.locator(".fr:not([hidden]) a.btn-accent")).toHaveAttribute("href", /contact(\.html)?#work/);
});

test("projects filter: chips show matching apps only", async ({ page }) => {
  await page.goto("/projects/");
  const cards = page.locator(".app-grid .app-card[data-status]");
  const total = await cards.count();
  expect(total).toBeGreaterThanOrEqual(5);
  await page.locator('.filter-chip[data-filter="android"]').click();
  await expect(page.locator('.filter-chip[data-filter="android"]')).toHaveAttribute("aria-pressed", "true");
  const shown = await page.locator(".app-grid .app-card[data-status]:not(.is-hidden)").count();
  expect(shown).toBeGreaterThan(0);
  expect(shown).toBeLessThan(total);
  await page.locator('.filter-chip[data-filter="all"]').click();
  await expect(page.locator(".app-grid .app-card[data-status]:not(.is-hidden)")).toHaveCount(total);
});

test("news filter: news#Rotera opens with only Rotera posts", async ({ page }) => {
  await page.goto("/news#Rotera");
  await expect(page.locator('.filter-chip[data-filter="Rotera"]')).toHaveAttribute("aria-pressed", "true");
  const visible = page.locator(".post[data-app]:not(.is-hidden)");
  expect(await visible.count()).toBeGreaterThan(0);
  for (const app of await visible.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.app))) expect(app).toBe("Rotera");
});

test("screenshot gallery opens a lightbox that works with the keyboard", async ({ page, isMobile }) => {
  await page.goto("/projects/PayDay/");
  const shots = page.locator(".shots img");
  expect(await shots.count()).toBeGreaterThan(2);
  await shots.first().scrollIntoViewIfNeeded();
  await shots.first().click();
  const box = page.locator(".lightbox");
  await expect(box).toBeVisible();
  await expect(box.locator(".lightbox-count")).toHaveText(/^1 \/ \d+$/);
  if (!isMobile) {
    await page.keyboard.press("ArrowRight");
    await expect(box.locator(".lightbox-count")).toHaveText(/^2 \/ \d+$/);
  }
  await expect(box.locator(".lightbox-stage img")).toHaveAttribute("alt", /.+/);
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
});

test("gallery arrows scroll the strip on desktop", async ({ page, isMobile }) => {
  test.skip(isMobile, "arrows are hidden on touch screens");
  await page.goto("/projects/PayDay/");
  const strip = page.locator(".shots");
  await strip.scrollIntoViewIfNeeded();
  await page.locator(".gallery").hover();
  const before = await strip.evaluate((el) => el.scrollLeft);
  await page.locator(".gallery-btn.next").first().click();
  await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
});

test.describe("promo", () => {
  test("promo prices show while the offer runs", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-20T12:00:00+01:00"));
    await page.goto("/services");
    await expect(page.locator(".package .amount s").first()).toBeVisible();
    await expect(page.locator(".promo-badge").first()).toBeVisible();
  });

  test("normal prices return by themselves after PROMO.until", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2027-01-01T08:00:00+01:00"));
    await page.goto("/services");
    await expect(page.locator(".package .amount s")).toHaveCount(0);
    await expect(page.locator(".promo-badge")).toHaveCount(0);
    await page.goto("/");
    await expect(page.locator(".promo-kicker")).toBeHidden();
  });
});

const STORES: Record<string, RegExp[]> = {
  MouseController: [/apps\.apple\.com\/.*id6766896246/, /apps\.apple\.com\/.*id6781235744/],
  PayDay: [/apps\.apple\.com\/.*id6819828248/, /play\.google\.com\/store\/apps\/details\?id=com\.slon3studio\.payday/],
  Rotera: [/apps\.apple\.com\/.*id6821974105/],
  Slippy: [/apps\.apple\.com\/.*id6821976978/],
  Tacka: [/apps\.apple\.com\/.*id6823619182/],
};

for (const [app, patterns] of Object.entries(STORES)) {
  for (const prefix of ["", "/sl"]) {
    test(`store links on ${prefix}/projects/${app}/`, async ({ page }) => {
      test.skip(test.info().project.name !== "chromium-desktop", "markup check, run once");
      await page.goto(`${prefix}/projects/${app}/`);
      const hrefs = await page.locator(".app-actions a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      for (const re of patterns) expect(hrefs.some((h) => re.test(h)), `${re} in ${hrefs.join(", ")}`).toBe(true);
    });
  }
}

test("every button-styled link and button has a name and a destination", async ({ page }) => {
  test.skip(test.info().project.name !== "chromium-desktop", "markup check, run once");
  for (const path of ["/", "/services", "/plans/app", "/projects/", "/about", "/contact", "/sl/", "/sl/services"]) {
    await page.goto(path);
    const problems = await page.locator("a.btn, button.btn, .nav-cta, .card-link").evaluateAll((els) =>
      els
        .filter((el) => !(el.textContent || "").trim() && !el.getAttribute("aria-label"))
        .concat(els.filter((el) => el.tagName === "A" && !(el.getAttribute("href") || "").trim()))
        .map((el) => el.outerHTML.slice(0, 120))
    );
    expect(problems, path).toEqual([]);
  }
});

test("reduced motion: content is visible without waiting for reveal animations", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await guardNetwork(context);
  const page = await context.newPage();
  await page.goto("/");
  await page.locator("#projects").scrollIntoViewIfNeeded();
  const opacity = await page.locator("#projects .reveal").first().evaluate((el) => getComputedStyle(el).opacity);
  expect(Number(opacity)).toBe(1);
  const smooth = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  test.info().annotations.push({ type: "scroll-behavior-under-reduced-motion", description: smooth });
  await context.close();
});
