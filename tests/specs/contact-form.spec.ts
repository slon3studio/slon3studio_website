// "Get a quote" form and newsletter form. NOTHING is ever sent: every request to Formspree is
// intercepted in the browser and answered with a fake response (see guardNetwork).
import { test, expect } from "@playwright/test";
import { guardNetwork, type Guard } from "../helpers/site";

let guard: Guard;
test.beforeEach(async ({ context }) => {
  guard = await guardNetwork(context);
});

for (const lang of ["en", "sl"] as const) {
  const path = lang === "en" ? "/contact" : "/sl/contact";

  test.describe(`quote form (${lang})`, () => {
    test("required fields block an empty submit", async ({ page }) => {
      await page.goto(path + "#work");
      const form = page.locator("form.project-form");
      await form.locator('button[type="submit"]').click();
      expect(await form.evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(false);
      for (const name of ["name", "email", "message"]) {
        const valid = await form.locator(`[name="${name}"]`).evaluate((el: HTMLInputElement) => el.validity.valid);
        expect(valid, `${name} is required`).toBe(false);
      }
      expect(guard.formPosts).toHaveLength(0);
    });

    test("an invalid email is rejected before sending", async ({ page }) => {
      await page.goto(path + "#work");
      const form = page.locator("form.project-form");
      await form.locator('[name="name"]').fill("Test Person");
      await form.locator('[name="email"]').fill("not-an-email");
      await form.locator('[name="message"]').fill("Automated test, never sent.");
      await form.locator('button[type="submit"]').click();
      expect(await form.locator('[name="email"]').evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);
      expect(guard.formPosts).toHaveLength(0);
    });

    test("fields have labels and the honeypot is hidden from people", async ({ page }) => {
      await page.goto(path + "#work");
      const form = page.locator("form.project-form");
      for (const name of ["name", "email", "package", "budget", "timeline", "company", "message"]) {
        const field = form.locator(`[name="${name}"]`);
        const label = await field.evaluate((el: HTMLInputElement) => (el.labels?.[0]?.textContent || el.getAttribute("aria-label") || "").trim());
        expect(label.length, `${name} has a label`).toBeGreaterThan(2);
      }
      // Visually hidden (1px clipped box), out of the tab order and hidden from screen readers
      const hp = form.locator("label.hp");
      await expect(hp).toHaveAttribute("aria-hidden", "true");
      const box = await hp.boundingBox();
      expect(box!.width * box!.height).toBeLessThanOrEqual(1);
      await expect(form.locator('[name="_gotcha"]')).toHaveAttribute("tabindex", "-1");
    });

    test("?package= preselects the package", async ({ page }) => {
      for (const pkg of ["landing", "website", "app", "custom", "care"]) {
        await page.goto(`${path}?package=${pkg}#work`);
        await expect(page.locator('form.project-form select[name="package"]')).toHaveValue(pkg);
      }
      await page.goto(`${path}?package=<script>#work`);
      await expect(page.locator('form.project-form select[name="package"]')).toHaveValue("");
    });

    test("feature chips toggle aria-pressed", async ({ page }) => {
      await page.goto(path + "#work");
      const chip = page.locator(".pick-chip").first();
      await expect(chip).toHaveAttribute("aria-pressed", "false");
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "false");
    });

    test("a valid request shows the thank-you status (request intercepted, not sent)", async ({ page }) => {
      await page.goto(`${path}?package=website#work`);
      const form = page.locator("form.project-form");
      await form.locator('[name="name"]').fill("Playwright Test");
      await form.locator('[name="email"]').fill("test@example.invalid");
      await form.locator('[name="message"]').fill("Automated test. This request is intercepted and never sent.");
      await page.locator(".pick-chip").nth(1).click();
      await form.locator('button[type="submit"]').click();
      await expect(form.locator(".form-status")).toBeVisible();
      await expect(form.locator(".form-status")).not.toHaveClass(/is-error/);
      expect(guard.formPosts).toHaveLength(1);
      const body = JSON.parse(guard.formPosts[0].body);
      expect(body).toMatchObject({ name: "Playwright Test", email: "test@example.invalid", language: lang });
      expect(body.package).toContain(lang === "en" ? "Business website" : "");
      // The form resets after success
      await expect(form.locator('[name="name"]')).toHaveValue("");
    });

    test("a failed send shows an error with an email fallback", async ({ page, context }) => {
      // Registered after guardNetwork, so this handler wins: a fake server error, still nothing sent
      await context.route(/formspree\.io/, (route) => route.fulfill({ status: 500, body: "{}" }));
      await page.goto(path + "#work");
      const form = page.locator("form.project-form");
      await form.locator('[name="name"]').fill("Playwright Test");
      await form.locator('[name="email"]').fill("test@example.invalid");
      await form.locator('[name="message"]').fill("Automated test, intercepted.");
      await form.locator('button[type="submit"]').click();
      await expect(form.locator(".form-status")).toHaveClass(/is-error/);
      await expect(form.locator('.form-status a[href^="mailto:"]')).toBeVisible();
    });
  });
}

test("newsletter form validates and never really subscribes", async ({ page }) => {
  await page.goto("/news");
  const form = page.locator("form.newsletter-form").first();
  await form.scrollIntoViewIfNeeded();
  await form.locator('button[type="submit"]').click();
  expect(await form.evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(false);
  await form.locator('[name="email"]').fill("test@example.invalid");
  await form.locator('button[type="submit"]').click();
  await expect(form.locator(".form-status")).toBeVisible();
  expect(guard.formPosts).toHaveLength(1);
});
