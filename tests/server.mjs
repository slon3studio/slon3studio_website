// Development-only static server that behaves like Cloudflare Pages for this site.
//
//   /about                  -> about.html
//   /projects/PayDay/       -> projects/PayDay/index.html
//   /projects/PayDay        -> 308 to /projects/PayDay/   (folder without slash)
//   /about.html             -> served as-is (script.js adds .html on localhost, so allow it)
//   anything else           -> 404.html with status 404
//
// Files that are never part of the public site (tests, docs, ad material, raw photos,
// dotfiles) are hidden so tests see the same thing a visitor would.
//
// It serves HTTPS with a local self-signed certificate (made once with openssl in tests/.cert/),
// because every page's CSP has "upgrade-insecure-requests": WebKit would otherwise rewrite
// http://127.0.0.1 asset URLs to https and every image and stylesheet would fail to load.
// Set HTTP=1 to serve plain HTTP instead (Chromium only).
//
// Usage: node server.mjs [port]     (default 4173, or PORT env var)

import { createServer as createHttpServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { stat, readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT || process.argv[2] || 4173);
const HOST = process.env.HOST || "127.0.0.1";

// Top-level paths that exist locally but are not (or should not be) on the live site.
const HIDDEN = [
  "tests",
  "docs",
  "advertizment",
  "Photos",
  "PromoPhotos",
  "node_modules",
  "CLAUDE.md",
];

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

const isFile = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};

const isDir = async (p) => {
  try {
    return (await stat(p)).isDirectory();
  } catch {
    return false;
  }
};

const isHidden = (rel) => {
  const parts = rel.split("/").filter(Boolean);
  if (!parts.length) return false;
  if (parts.some((p) => p.startsWith("."))) return true;
  return HIDDEN.includes(parts[0]);
};

async function resolvePath(urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, "");
  if (isHidden(rel)) return null;
  const abs = normalize(join(ROOT, rel));
  if (abs !== ROOT && !abs.startsWith(ROOT + sep)) return null; // no path traversal

  if (urlPath.endsWith("/")) {
    const index = join(abs, "index.html");
    return (await isFile(index)) ? { file: index } : null;
  }
  if (await isFile(abs)) return { file: abs };
  if (await isFile(abs + ".html")) return { file: abs + ".html" };
  if (await isDir(abs) && (await isFile(join(abs, "index.html")))) return { redirect: urlPath + "/" };
  return null;
}

function certificate() {
  const dir = fileURLToPath(new URL("./.cert/", import.meta.url));
  const key = join(dir, "key.pem");
  const cert = join(dir, "cert.pem");
  if (!existsSync(key) || !existsSync(cert)) {
    mkdirSync(dir, { recursive: true });
    execFileSync("openssl", [
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "825",
      "-keyout", key, "-out", cert, "-subj", "/CN=127.0.0.1",
      "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost",
    ], { stdio: "ignore" });
  }
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

const useHttp = !!process.env.HTTP;
const handler = async (req, res) => {
  try {
    const url = new URL(req.url, `https://${req.headers.host}`);
    const found = await resolvePath(url.pathname);

    if (found && found.redirect) {
      res.writeHead(308, { Location: found.redirect + url.search });
      return res.end();
    }

    let file = found && found.file;
    let status = 200;
    if (!file) {
      file = join(ROOT, "404.html");
      status = 404;
    }

    const body = await readFile(file);
    res.writeHead(status, {
      "Content-Type": TYPES[extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end(String(err));
  }
};

const server = useHttp ? createHttpServer(handler) : createHttpsServer(certificate(), handler);
server.listen(PORT, HOST, () => {
  console.log(`slon3studio dev server: ${useHttp ? "http" : "https"}://${HOST}:${PORT}/  (root ${ROOT})`);
});
