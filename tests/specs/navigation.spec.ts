// Header navigation on desktop and the hamburger menu on smaller screens.
import { test, expect } from "@playwright/test";
import { guardNetwork } from "../helpers/site";

const TOP = [
  { path: "/", label: "Home" },
  { path: "/projects/", label: "Projects" },
  { path: "/services", label: "Services" },
  { path: "/news", label: "News" },
  { path: "/about", label: "About" },
  { path: "/contact", label: "Contact" },
];
const TOP_SL = ["Domov", "Projekti", "Storitve", "Novice", "O nas", "Kontakt"];

test.beforeEach(async ({ context }) => {
  await guardNetwork(context);
});

test("header has the same seven links plus the language switch on every top page", async ({ page }) => {
  for (const { path, label } of TOP) {
    await page.goto(path);
    const nav = page.locator(".site-nav");
    await expect(nav.locator("a")).toHaveCount(8);
    await expect(nav.locator("a.nav-cta")).toHaveAttribute("href", /contact(\.html)?#work$/);
    await expect(nav.locator("a.lang-switch")).toHaveText("SL");
    await expect(nav.locator('a[aria-current="page"]'), `current item on ${path}`).toHaveText(label);
  }
});

test("Slovenian header uses Slovenian labels", async ({ page }) => {
  await page.goto("/sl/");
  const labels = await page.locator(".site-nav a:not(.nav-cta):not(.lang-switch)").allInnerTexts();
  expect(labels.map((s) => s.trim())).toEqual(TOP_SL);
  await expect(page.locator(".site-nav a.lang-switch")).toHaveText("EN");
});

test("clicking each header link opens that page", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const { path, label } of TOP.slice(1)) {
    if (isMobile || (page.viewportSize()?.width ?? 1440) < 1080) await page.locator(".nav-toggle").click();
    await page.locator(".site-nav a", { hasText: new RegExp(`^${label}$`) }).first().click();
    await expect(page).toHaveURL(new RegExp(path.replace(/\/$/, "") + "(\\.html|/|/index\\.html)?$"));
    await expect(page.locator("h1")).toBeVisible();
  }
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("opens, shows every link, and closes with Escape and after a tap", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator(".nav-toggle");
    const nav = page.locator(".site-nav");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav.locator("a", { hasText: "Services" })).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    for (const { label } of TOP) await expect(nav.locator("a", { hasText: new RegExp(`^${label}$`) })).toBeVisible();
    await expect(nav.locator("a.nav-cta")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav.locator("a", { hasText: "Services" })).toBeHidden();

    await toggle.click();
    await nav.locator("a", { hasText: "Services" }).click();
    await expect(page).toHaveURL(/services/);
    await expect(page.locator(".nav-toggle")).toHaveAttribute("aria-expanded", "false");
  });

  test("toggle is a 44px touch target with an accessible name", async ({ page }) => {
    await page.goto("/");
    const box = await page.locator(".nav-toggle").boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".nav-toggle")).toHaveAccessibleName(/menu/i);
  });

  test("open menu fits on screen and does not cause sideways scrolling", async ({ page }) => {
    await page.goto("/");
    await page.locator(".nav-toggle").click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    const last = await page.locator(".site-nav a").last().boundingBox();
    expect(last!.x + last!.width).toBeLessThanOrEqual(390);
  });
});

test.describe("tablet width uses the menu button", () => {
  test.use({ viewport: { width: 1024, height: 768 } });
  test("menu button visible below 1080px", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".nav-toggle")).toBeVisible();
  });
});

test("skip to content: keyboard users reach the main heading quickly", async ({ page, browserName, isMobile }) => {
  test.skip(isMobile || browserName === "webkit", "Tab focus order differs on touch devices and in WebKit without full keyboard access");
  await page.goto("/");
  // Count how many Tab presses until focus leaves the header (documents current behaviour)
  let presses = 0;
  for (; presses < 20; presses++) {
    await page.keyboard.press("Tab");
    const inHeader = await page.evaluate(() => !!document.activeElement?.closest(".site-header"));
    if (!inHeader) break;
  }
  test.info().annotations.push({ type: "tab-stops-in-header", description: String(presses) });
  // There is no skip link today; this only fails if the header grows past 12 stops.
  expect(presses).toBeLessThanOrEqual(12);
});
