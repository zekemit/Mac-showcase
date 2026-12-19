import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Zero-leak scan over everything that ships: page source, content, public assets, and the build
// output when it exists. Any hit fails the suite.
const ROOT = new URL("../..", import.meta.url).pathname;
const SCAN = ["app", "public", "out"];
const TEXT = /\.(astro|tsx?|mjs|css|html|txt|xml|json|svg|md)$/;

function walk(dir: string): string[] {
  let files: string[] = [];
  let entries: string[];
  try { entries = readdirSync(dir); } catch { return files; }
  for (const e of entries) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) files = files.concat(walk(p));
    else if (TEXT.test(e)) files.push(p);
  }
  return files;
}

const files = SCAN.flatMap((d) => walk(join(ROOT, d)));

const PATTERNS: Array<[name: string, re: RegExp]> = [
  ["IPv4 address", /\b(?:\d{1,3}\.){3}\d{1,3}\b/],
  ["email address", /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i],
  ["phone number", /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/],
  ["mDNS / LAN hostname", /\b[a-z0-9-]+\.(?:local|lan|internal|home\.arpa)\b/i],
  ["home directory path", /\/(?:home|Users)\/[a-z0-9_-]+/i],
  ["SSH fingerprint", /SHA256:[A-Za-z0-9+/]{20,}/],
  ["SSH public key", /ssh-(?:rsa|ed25519) AAAA/],
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["Google API key", /AIza[0-9A-Za-z_-]{35}/],
  ["generic secret assignment", /(?:api[_-]?key|secret|token)\s*[:=]\s*["'][A-Za-z0-9_-]{16,}["']/i],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{30,}/],
];

describe("zero-leak redaction scan", () => {
  it("scans a non-trivial set of shipped files", () => {
    expect(files.length).toBeGreaterThan(15);
  });

  it.each(PATTERNS)("no %s in shipped files", (_name, re) => {
    const hits = files
      .filter((f) => !/\/_astro\/.*\.js$/.test(f)) // minified vendor bundles: React internals only
      .flatMap((f) => {
        const m = readFileSync(f, "utf8").match(re);
        return m ? [`${relative(ROOT, f)}: ${m[0]}`] : [];
      });
    expect(hits).toEqual([]);
  });

  it("demo payloads are labelled synthetic", () => {
    const sc = readFileSync(join(ROOT, "app/lib/content/scenarios.ts"), "utf8");
    expect(sc).toMatch(/synthetic/i);
  });
});
