// Post-build: hash every inline executable <script> in out/**/*.html into the CSP, then write out/_headers.
// Fails the build if the template placeholder is missing or a page carries an inline event handler.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const html = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") && html.push(p); } };
walk(OUT);

const hashes = new Set();
const EXEC = /^(|text\/javascript|module|application\/javascript)$/i;
for (const file of html) {
  const src = readFileSync(file, "utf8");
  if (/\son[a-z]+\s*=\s*["']/i.test(src.replace(/<script[\s\S]*?<\/script>/gi, ""))) throw new Error(`${file}: inline event handler attribute`);
  for (const m of src.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] ?? "";
    if (/\ssrc\s*=/.test(attrs)) continue;
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? "";
    if (!EXEC.test(type)) continue; // JSON-LD and other data blocks are not executed
    hashes.add(`'sha256-${createHash("sha256").update(m[2], "utf8").digest("base64")}'`);
  }
}
const tpl = readFileSync("headers.template", "utf8");
if (!tpl.includes("__SCRIPT_HASHES__")) throw new Error("headers.template lacks __SCRIPT_HASHES__");
const body = tpl.split("\n").filter((l) => !l.startsWith("#")).join("\n").replace("__SCRIPT_HASHES__", [...hashes].sort().join(" "));
writeFileSync(join(OUT, "_headers"), body);
console.log(`csp-headers: ${html.length} pages, ${hashes.size} inline script hash(es) -> out/_headers`);
