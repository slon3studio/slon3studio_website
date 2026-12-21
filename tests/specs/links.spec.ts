// Internal links, assets and #anchors on every page resolve, using the raw HTML hrefs
// (JavaScript off, so the localhost ".html" rewrite in script.js does not hide problems).
// External links are listed in reports/external-links.json; set LIVE_LINKS=1 to also check them
// with read-only HEAD/GET requests.
import { test, expect } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { htmlFiles, ROOT } from "../helpers/site";

test.use({ javaScriptEnabled: false });

type Ref = { from: string; url: string; kind: string };

test("internal links, assets and anchors resolve", async ({ browser, baseURL, request }) => {
  test.setTimeout(240_000);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const refs: Ref[] = [];
  const stubs: { from: string; target: string }[] = [];

  for (const f of htmlFiles()) {
    if (f.redirect) {
      // Redirect stubs: read the meta refresh target from the file (a browser would follow it at once)
      const html = readFileSync(join(ROOT, f.file), "utf8");
      const m = html.match(/http-equiv="refresh"\s+content="[^"]*url=([^"]+)"/i);
      expect(m, `refresh target in ${f.file}`).toBeTruthy();
      stubs.push({ from: f.path, target: new URL(m![1], new URL(f.path, baseURL)).href });
      continue;
    }
    const res = await page.goto(f.path, { waitUntil: "domcontentloaded" });
    expect(res?.status(), `status of ${f.path}`).toBeLessThan(400);
    const found = await page.evaluate(() => {
      const out: { url: string; kind: string }[] = [];
      document.querySelectorAll("a[href]").forEach((a) => out.push({ url: (a as HTMLAnchorElement).href, kind: "link" }));
      document.querySelectorAll("img[src], script[src], video[src], source[src], track[src]").forEach((el) => out.push({ url: (el as any).src, kind: "asset" }));
      document.querySelectorAll("video[poster]").forEach((v) => out.push({ url: (v as HTMLVideoElement).poster, kind: "asset" }));
      document.querySelectorAll("img[srcset], source[srcset]").forEach((el) =>
        el.getAttribute("srcset")!.split(",").forEach((s) => out.push({ url: new URL(s.trim().split(/\s+/)[0], location.href).href, kind: "asset" }))
      );
      document.querySelectorAll('link[rel~="stylesheet"], link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]').forEach((l) => out.push({ url: (l as HTMLLinkElement).href, kind: "asset" }));
      document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach((m) => out.push({ url: m.getAttribute("content")!, kind: "og" }));
      const refresh = document.querySelector('meta[http-equiv="refresh"]');
      const target = refresh ? new URL(refresh.getAttribute("content")!.split("url=")[1], location.href).href : null;
      return { out, target };
    });
    found.out.forEach((r) => refs.push({ from: f.path, ...r }));
    if (found.target) stubs.push({ from: f.path, target: found.target });
  }
  await context.close();

  const origin = new URL(baseURL!).origin;
  const toLocal = (u: string) => u.replace("https://slon3studio.si", origin);
  const local = refs.filter((r) => toLocal(r.url).startsWith(origin));
  const external = refs.filter((r) => /^https?:/.test(r.url) && !toLocal(r.url).startsWith(origin));

  // 1. Every local URL answers below 400 (after redirects)
  const cache = new Map<string, { status: number; html: string }>();
  const fetchOnce = async (u: string) => {
    if (!cache.has(u)) {
      const res = await request.get(u, { maxRedirects: 5 });
      const type = res.headers()["content-type"] || "";
      cache.set(u, { status: res.status(), html: type.includes("html") ? await res.text() : "" });
    }
    return cache.get(u)!;
  };
  const broken: string[] = [];
  for (const r of [...local, ...stubs.map((s) => ({ from: s.from, url: s.target, kind: "redirect-target" }))]) {
    const url = toLocal(r.url).split("#")[0];
    const { status } = await fetchOnce(url);
    if (status >= 400) broken.push(`${status} ${r.kind} ${url.replace(origin, "")}  (on ${r.from})`);
  }

  // 2. #anchors point at an id (or a news/app filter key) on the target page
  const badAnchors: string[] = [];
  for (const r of local.filter((r) => r.kind === "link" && r.url.includes("#"))) {
    const [url, hash] = toLocal(r.url).split("#");
    if (!hash) continue;
    const { html, status } = await fetchOnce(url);
    if (status >= 400 || !html) continue;
    const id = decodeURIComponent(hash);
    const ok = new RegExp(`\\sid="${id}"|data-filter="${id}"`).test(html);
    if (!ok) badAnchors.push(`#${id} on ${url.replace(origin, "")}  (linked from ${r.from})`);
  }

  // 3. Report external links (and optionally check them)
  const uniqueExternal = [...new Set(external.map((r) => r.url.split("#")[0]))].sort();
  const externalStatus: Record<string, number | string> = {};
  if (process.env.LIVE_LINKS) {
    for (const u of uniqueExternal.filter((u) => !/^mailto:/.test(u))) {
      try {
        const res = await request.fetch(u, { method: "GET", maxRedirects: 5, timeout: 15_000 });
        externalStatus[u] = res.status();
      } catch (e) {
        externalStatus[u] = String(e).slice(0, 120);
      }
    }
  }
  mkdirSync(join(ROOT, "tests/reports"), { recursive: true });
  writeFileSync(
    join(ROOT, "tests/reports/external-links.json"),
    JSON.stringify({ count: uniqueExternal.length, checked: !!process.env.LIVE_LINKS, links: uniqueExternal, status: externalStatus }, null, 2)
  );

  expect(broken, "broken internal links or assets").toEqual([]);
  expect(badAnchors, "anchors without a matching id").toEqual([]);
  if (process.env.LIVE_LINKS) {
    const bad = Object.entries(externalStatus).filter(([, s]) => typeof s !== "number" || s >= 400);
    test.info().annotations.push({ type: "external-links", description: JSON.stringify(bad) });
  }
});
