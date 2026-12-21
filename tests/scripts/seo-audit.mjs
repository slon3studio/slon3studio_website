// Static SEO audit of the local HTML files (no network). Writes tests/reports/seo.json and
// tests/reports/seo.md. Usage: npm run seo
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const ORIGIN = "https://slon3studio.si";
const SKIP = new Set(["tests", "docs", "advertizment", "Photos", "PromoPhotos", "node_modules", "archive"]);

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const abs = join(dir, name);
    const rel = relative(ROOT, abs);
    if (SKIP.has(rel.split("/")[0])) continue;
    if (statSync(abs).isDirectory()) walk(abs);
    else if (name.endsWith(".html")) files.push(rel);
  }
})(ROOT);

const sitemap = new Set([...readFileSync(join(ROOT, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&[a-z]+;/g, " ");
const text = (s) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const meta = (html, attr, name) => {
  const re = new RegExp(`<meta[^>]+${attr}="${name}"[^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decode(tag.match(/content="([^"]*)"/i)?.[1] ?? "") : null;
};
const urlOf = (rel) => {
  let p = "/" + rel.replace(/\.html$/, "");
  if (p.endsWith("/index")) p = p.slice(0, -5);
  return ORIGIN + p;
};

const pages = [];
const inbound = {};
for (const rel of files) {
  const html = readFileSync(join(ROOT, rel), "utf8");
  const url = urlOf(rel);
  const redirect = /http-equiv="refresh"/i.test(html);
  const headings = [...html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ level: +m[1], text: text(m[2]) }));
  const skips = [];
  // Heading order inside <main> only (the footer uses h3 for column titles)
  const mainHtml = html.match(/<main[\s\S]*<\/main>/i)?.[0] || "";
  const mainHeads = [...mainHtml.matchAll(/<h([1-6])[^>]*>/gi)].map((m) => +m[1]);
  for (let i = 1; i < mainHeads.length; i++) if (mainHeads[i] > mainHeads[i - 1] + 1) skips.push(`h${mainHeads[i - 1]}→h${mainHeads[i]}`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].flatMap((m) => {
    try {
      const j = JSON.parse(m[1]);
      const nodes = j["@graph"] || [j];
      return nodes.map((n) => n["@type"]);
    } catch {
      return ["INVALID-JSON"];
    }
  });
  const alternates = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/gi)].map((m) => [m[1], m[2]]));

  // Internal links for inbound counts (resolve relative hrefs against this page)
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#?]+)[^"]*"/gi)) {
    const h = m[1];
    if (/^(mailto:|https?:\/\/(?!slon3studio\.si))/i.test(h)) continue;
    let target = new URL(h, url).href;
    inbound[target] = (inbound[target] || 0) + 1;
  }

  pages.push({
    file: rel,
    url,
    redirect,
    inSitemap: sitemap.has(url),
    lang: html.match(/<html[^>]*lang="([^"]+)"/i)?.[1] || null,
    title: text(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || ""),
    description: meta(html, "name", "description"),
    robots: meta(html, "name", "robots"),
    canonical: html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1] || null,
    alternates,
    og: { title: meta(html, "property", "og:title"), description: meta(html, "property", "og:description"), image: meta(html, "property", "og:image"), url: meta(html, "property", "og:url"), type: meta(html, "property", "og:type"), locale: meta(html, "property", "og:locale") },
    twitter: meta(html, "name", "twitter:card"),
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    headingSkips: [...new Set(skips)],
    imgCount: imgs.length,
    imgNoAlt: imgs.filter((t) => !/\balt=/.test(t)).length,
    imgEmptyAlt: imgs.filter((t) => /\balt=""/.test(t)).length,
    imgNoDims: imgs.filter((t) => !/\bwidth=/.test(t) || !/\bheight=/.test(t)).length,
    jsonLd: ld,
    words: text(mainHtml).split(" ").filter(Boolean).length,
  });
}

const real = pages.filter((p) => !p.redirect && !p.file.startsWith("404"));
for (const p of real) p.inbound = inbound[p.url] || inbound[p.url + "/"] || 0;

const dupes = (key) => {
  const m = {};
  real.forEach((p) => p[key] && (m[p[key]] = [...(m[p[key]] || []), p.url.replace(ORIGIN, "")]));
  return Object.fromEntries(Object.entries(m).filter(([, v]) => v.length > 1));
};

const issues = [];
for (const p of real) {
  const u = p.url.replace(ORIGIN, "");
  if (!p.title) issues.push([u, "missing title"]);
  else if (p.title.length > 65) issues.push([u, `title ${p.title.length} chars (may be cut in results)`]);
  else if (p.title.length < 25) issues.push([u, `short title (${p.title.length} chars)`]);
  if (!p.description) issues.push([u, "missing meta description"]);
  else if (p.description.length > 165) issues.push([u, `description ${p.description.length} chars`]);
  else if (p.description.length < 70) issues.push([u, `short description (${p.description.length} chars)`]);
  if (p.canonical !== p.url) issues.push([u, `canonical ${p.canonical} != ${p.url}`]);
  if (p.h1.length !== 1) issues.push([u, `${p.h1.length} h1`]);
  if (p.headingSkips.length) issues.push([u, `heading level skips in main: ${p.headingSkips.join(", ")}`]);
  if (!p.og.image) issues.push([u, "no og:image"]);
  if (p.og.url && p.og.url !== p.url) issues.push([u, `og:url ${p.og.url} != canonical`]);
  if (!p.og.locale) issues.push([u, "no og:locale"]);
  if (p.imgNoAlt) issues.push([u, `${p.imgNoAlt} <img> without alt`]);
  if (p.imgNoDims) issues.push([u, `${p.imgNoDims} <img> without width/height`]);
  if (!p.inSitemap) issues.push([u, "not in sitemap.xml"]);
  if (p.robots && /noindex/.test(p.robots)) issues.push([u, "noindex"]);
}
const stubIssues = pages.filter((p) => p.redirect && !(p.robots || "").includes("noindex")).map((p) => p.file);

const report = { generated: new Date().toISOString(), pages: real.length, redirectStubs: pages.filter((p) => p.redirect).length, duplicateTitles: dupes("title"), duplicateDescriptions: dupes("description"), stubsWithoutNoindex: stubIssues, issues, detail: pages };
mkdirSync(join(ROOT, "tests/reports"), { recursive: true });
writeFileSync(join(ROOT, "tests/reports/seo.json"), JSON.stringify(report, null, 2));

const md = [
  `# SEO audit (static, ${report.generated.slice(0, 10)})`,
  "",
  `Pages: ${real.length} real, ${report.redirectStubs} redirect stubs.`,
  "",
  "| Page | Title (len) | Description (len) | h1 | Inbound links | Words | JSON-LD |",
  "|---|---|---|---|---|---|---|",
  ...real.map((p) => `| ${p.url.replace(ORIGIN, "")} | ${p.title.replace(/\|/g, "/")} (${p.title.length}) | ${(p.description || "—").slice(0, 70).replace(/\|/g, "/")}… (${p.description?.length || 0}) | ${p.h1.join(" / ")} | ${p.inbound} | ${p.words} | ${p.jsonLd.join(", ") || "—"} |`),
  "",
  "## Issues",
  "",
  ...issues.map(([u, i]) => `- \`${u}\`: ${i}`),
  "",
  "## Duplicate titles",
  "",
  ...Object.entries(report.duplicateTitles).map(([t, us]) => `- "${t}": ${us.join(", ")}`),
  "",
  "## Duplicate descriptions",
  "",
  ...Object.entries(report.duplicateDescriptions).map(([t, us]) => `- "${t.slice(0, 80)}…": ${us.join(", ")}`),
].join("\n");
writeFileSync(join(ROOT, "tests/reports/seo.md"), md);
console.log(`SEO audit: ${real.length} pages, ${issues.length} issues. See tests/reports/seo.md`);
