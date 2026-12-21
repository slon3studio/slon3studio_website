// Responsive sweep: key pages at 8 widths. Saves screenshots to tests/screenshots/<engine>/ and a
// layout report (overflow, clipped text, small tap targets, overlaps) to tests/reports/responsive/.
// Run: npm run test:visual (Chromium) or npm run test:visual:all (Chromium, WebKit, Firefox).
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { guardNetwork, KEY_PATHS, ROOT } from "../helpers/site";

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const HEIGHT: Record<number, number> = { 320: 640, 375: 812, 390: 844, 430: 932, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };
// Full-page screenshots for every width in Chromium; WebKit/Firefox take a representative subset.
const SHOT_WIDTHS: Record<string, number[]> = { chromium: WIDTHS, webkit: [375, 768, 1440], firefox: [375, 1440] };

const slug = (p: string) => (p === "/" ? "home" : p.replace(/^\/|\/$/g, "").replace(/\//g, "_"));

async function layoutReport(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const visible = (el: Element) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
    };
    const describe = (el: Element) => {
      const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : "";
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
      return `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls}${txt ? ` "${txt}"` : ""}`;
    };
    // Is the element inside something that clips or scrolls sideways (galleries, hidden menus)?
    const clippedByAncestor = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (["hidden", "auto", "scroll", "clip"].includes(s.overflowX)) return true;
        if (s.position === "fixed") return true;
      }
      return false;
    };

    const all = [...document.body.querySelectorAll("*")].filter((el) => !["SCRIPT", "STYLE", "BR"].includes(el.tagName));
    const overflowX = Math.max(0, (document.scrollingElement || document.documentElement).scrollWidth - vw);

    const offscreen = all
      .filter((el) => visible(el) && !clippedByAncestor(el))
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.right > vw + 1 || r.left < -1;
      })
      .filter((el) => !el.closest("[aria-hidden='true']"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return `${describe(el)} (${Math.round(r.left)}..${Math.round(r.right)} of ${vw})`;
      });

    const clippedText = all
      .filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .filter((el) => {
        const s = getComputedStyle(el);
        return s.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1 && !["auto", "scroll"].includes(s.overflowX);
      })
      .filter((el) => !el.closest("[aria-hidden='true'], .hp"))
      .map(describe);

    // WCAG 2.2 SC 2.5.8 target size: 24x24 CSS px minimum (inline links in sentences are exempt).
    const targets = [...document.querySelectorAll("a[href], button, input, select, textarea, [role='button'], summary")]
      .filter((el) => visible(el) && !el.closest(".hp"))
      .map((el) => ({ el, r: el.getBoundingClientRect() }));
    const isInline = (el: Element) => getComputedStyle(el).display === "inline" && /^(P|LI|SPAN|SMALL|TD|DD|LABEL)$/.test(el.parentElement?.tagName || "");
    const under24 = targets.filter(({ el, r }) => !isInline(el) && (r.width < 24 || r.height < 24)).map(({ el, r }) => `${describe(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    const under44 = targets.filter(({ el, r }) => !isInline(el) && (r.width < 44 || r.height < 44)).length;

    // Overlapping controls in the header and in button rows
    const overlaps: string[] = [];
    const groups = [
      [...document.querySelectorAll(".header-content > .brand, .header-content > .nav-toggle, .site-nav:not(.open) > a")],
      ...[...document.querySelectorAll(".btn-row")].map((row) => [...row.children]),
    ];
    for (const g of groups) {
      const vis = g.filter(visible);
      for (let i = 0; i < vis.length; i++)
        for (let j = i + 1; j < vis.length; j++) {
          const a = vis[i].getBoundingClientRect();
          const b = vis[j].getBoundingClientRect();
          const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ix > 2 && iy > 2) overlaps.push(`${describe(vis[i])} <> ${describe(vis[j])}`);
        }
    }

    const tinyText = all
      .filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12 && !el.closest("[aria-hidden='true']"))
      .map((el) => `${describe(el)} ${getComputedStyle(el).fontSize}`);

    const imgs = [...document.images].filter(visible).map((img) => {
      const r = img.getBoundingClientRect();
      const natural = img.naturalWidth / Math.max(1, img.naturalHeight);
      const shown = r.width / Math.max(1, r.height);
      const fit = getComputedStyle(img).objectFit;
      return { src: img.currentSrc.split("/").slice(-2).join("/"), distortion: Math.abs(natural - shown) / natural, fit, oversize: img.naturalWidth / Math.max(1, r.width * devicePixelRatio) };
    });
    const distorted = imgs.filter((i) => i.distortion > 0.03 && (i.fit === "fill" || i.fit === "")).map((i) => `${i.src} ${(i.distortion * 100).toFixed(0)}%`);
    const oversized = imgs.filter((i) => i.oversize > 2.5).map((i) => `${i.src} x${i.oversize.toFixed(1)}`);

    return { vw, overflowX, offscreen: [...new Set(offscreen)].slice(0, 15), clippedText: [...new Set(clippedText)].slice(0, 15), under24: [...new Set(under24)], under44, overlaps, tinyText: [...new Set(tinyText)].slice(0, 15), distorted, oversized: [...new Set(oversized)] };
  });
}

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] }, hasTouch: width <= 430 });

    for (const path of KEY_PATHS) {
      test(`${slug(path)} @ ${width}`, async ({ page, context, browserName }) => {
        await guardNetwork(context);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(path, { waitUntil: "load" });
        await page.evaluate(() => document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible")));
        await page.evaluate(() => document.fonts.ready);
        // Load lazy images before measuring and taking the screenshot
        await page.evaluate(async () => {
          document.querySelectorAll("img[loading='lazy']").forEach((i) => ((i as HTMLImageElement).loading = "eager"));
          await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }))));
        });
        await page.waitForTimeout(250);

        const report = await layoutReport(page);
        const dir = join(ROOT, "tests/reports/responsive", browserName);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, `${slug(path)}@${width}.json`), JSON.stringify({ path, width, ...report }, null, 2));

        if ((SHOT_WIDTHS[browserName] || []).includes(width)) {
          const shotDir = join(ROOT, "tests/screenshots", browserName, String(width));
          mkdirSync(shotDir, { recursive: true });
          await page.screenshot({ path: join(shotDir, `${slug(path)}.jpg`), fullPage: true, type: "jpeg", quality: 72 });
        }

        expect(report.overflowX, "page scrolls sideways").toBeLessThanOrEqual(1);
        expect(report.overlaps, "overlapping controls").toEqual([]);
      });
    }

    test(`open mobile menu @ ${width}`, async ({ page, context, browserName }) => {
      test.skip(width >= 1080, "desktop nav");
      await guardNetwork(context);
      await page.goto("/");
      await page.locator(".nav-toggle").click();
      await page.waitForTimeout(300);
      if ((SHOT_WIDTHS[browserName] || []).includes(width)) {
        const shotDir = join(ROOT, "tests/screenshots", browserName, String(width));
        mkdirSync(shotDir, { recursive: true });
        await page.screenshot({ path: join(shotDir, `menu-open.jpg`), type: "jpeg", quality: 72 });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });
  });
}
