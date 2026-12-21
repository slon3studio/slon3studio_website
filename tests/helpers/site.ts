// Shared helpers: the page list (from sitemap.xml), network guards and page checks.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext, Page } from "@playwright/test";

export const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
export const LIVE_ORIGIN = "https://slon3studio.si";

/** Every public URL path listed in sitemap.xml, e.g. "/", "/about", "/sl/projects/PayDay/". */
export function sitemapPaths(): string[] {
  const xml = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(LIVE_ORIGIN, "") || "/");
}

/** English pages only (no /sl/ prefix). */
export const enPaths = () => sitemapPaths().filter((p) => !p.startsWith("/sl/"));
/** Slovenian pages only. */
export const slPaths = () => sitemapPaths().filter((p) => p.startsWith("/sl/"));

/** The pages most visitors see; used where testing every page would be slow (screenshots, a11y). */
export const KEY_PATHS = [
  "/",
  "/services",
  "/plans/website",
  "/projects/",
  "/projects/PayDay/",
  "/projects/MouseController/",
  "/projects/PayDay/SupportPage",
  "/news",
  "/about",
  "/contact",
  "/sl/",
  "/sl/services",
  "/sl/projects/Rotera/",
  "/sl/contact",
];

/** All HTML files in the deployed part of the repo, as site paths ("/about", "/projects/PayDay/"). */
export function htmlFiles(): { path: string; file: string; redirect: boolean }[] {
  const skip = new Set(["tests", "docs", "advertizment", "Photos", "PromoPhotos", "node_modules", "archive"]);
  const out: { path: string; file: string; redirect: boolean }[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name.startsWith(".")) continue;
      const abs = join(dir, name);
      const rel = relative(ROOT, abs);
      if (skip.has(rel.split("/")[0])) continue;
      if (statSync(abs).isDirectory()) walk(abs);
      else if (name.endsWith(".html")) {
        const html = readFileSync(abs, "utf8");
        let p = "/" + rel.replace(/\.html$/, "");
        if (p.endsWith("/index")) p = p.slice(0, -"index".length);
        out.push({ path: p, file: rel, redirect: /http-equiv="refresh"/i.test(html) });
      }
    }
  };
  walk(ROOT);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** Map an English path to its Slovenian twin and back. */
export const toSl = (p: string) => (p === "/" ? "/sl/" : "/sl" + p);
export const toEn = (p: string) => (p === "/sl/" ? "/" : p.replace(/^\/sl/, ""));

// Hosts the tests must never reach: form backends and analytics.
const BLOCKED = [/formspree\.io/, /goatcounter\.com/, /gc\.zgo\.at/];

export type Guard = { blocked: string[]; formPosts: { url: string; body: string }[] };

/**
 * Block analytics and form backends for the whole context. Form posts are answered locally with a
 * fake "ok" so the success path can be tested; nothing leaves the machine.
 */
export async function guardNetwork(context: BrowserContext): Promise<Guard> {
  const guard: Guard = { blocked: [], formPosts: [] };
  await context.route(
    (url) => BLOCKED.some((re) => re.test(url.hostname)),
    async (route) => {
      const req = route.request();
      guard.blocked.push(req.url());
      if (/formspree\.io/.test(req.url()) && req.method() === "POST") {
        guard.formPosts.push({ url: req.url(), body: req.postData() || "" });
        return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
      }
      return route.abort("blockedbyclient");
    }
  );
  return guard;
}

export type Issues = { console: string[]; pageErrors: string[]; failed: string[]; badStatus: string[] };

/** Collect console errors, uncaught exceptions and failing local requests for one page. */
export function watchPage(page: Page, origin: string): Issues {
  const issues: Issues = { console: [], pageErrors: [], failed: [], badStatus: [] };
  const isBlocked = (u: string) => BLOCKED.some((re) => re.test(u));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // Errors caused by our own network blocking are expected noise.
    if (/blockedbyclient|ERR_BLOCKED_BY_CLIENT|goatcounter|gc\.zgo\.at|formspree/i.test(text)) return;
    if (isBlocked(msg.location().url || "")) return;
    // Playwright's WebKit build logs this for its own <video> control icons (blob: images vs the
    // page CSP img-src). Not caused by site code; see docs/TECHNICAL_DEBT.md (TD-video-controls).
    if (/^Button failed to load, iconName = /.test(text)) return;
    issues.console.push(text);
  });
  page.on("pageerror", (err) => issues.pageErrors.push(err.message));
  page.on("requestfailed", (req) => {
    if (isBlocked(req.url())) return;
    if (req.url().startsWith(origin)) issues.failed.push(`${req.url()} (${req.failure()?.errorText})`);
  });
  page.on("response", (res) => {
    if (res.url().startsWith(origin) && res.status() >= 400 && !res.url().endsWith("/favicon.ico"))
      issues.badStatus.push(`${res.status()} ${res.url()}`);
  });
  return issues;
}

/** Scroll through the page so lazy images and reveal-on-scroll sections load. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
}

/** Images that failed to load (after scrolling). Returns their src. */
export async function brokenImages(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const imgs = [...document.images];
    await Promise.all(
      imgs.map((img) => {
        img.loading = "eager";
        return img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 5000); });
      })
    );
    return imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.currentSrc || img.src);
  });
}

/** Horizontal overflow of the document, in CSS px (0 = none). */
export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => {
    const el = document.scrollingElement || document.documentElement;
    return Math.max(0, el.scrollWidth - el.clientWidth);
  });
}
