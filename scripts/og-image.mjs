// Renders public/og.png (1200x630) from HTML with the site's own self-hosted fonts.
// Provenance: render (R-LAW-02). Every string comes from app/lib/content/page.ts copy.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`../public/fonts/${f}`, import.meta.url)).toString("base64")}`;

const html = `<!doctype html><html><head><style>
@font-face{font-family:N;src:url(${font("newsreader-latin-wght.woff2")}) format("woff2");font-weight:200 800}
@font-face{font-family:M;src:url(${font("plex-mono-400.woff2")}) format("woff2");font-weight:400}
@font-face{font-family:M;src:url(${font("plex-mono-500.woff2")}) format("woff2");font-weight:500}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px;background:#f6f4ef;color:#161514}
body{padding:64px 72px;display:grid;grid-template-rows:auto 1fr auto;font-family:N}
.k{font:500 20px/1 M;letter-spacing:.08em;text-transform:uppercase;color:#5c5a55;display:flex;justify-content:space-between;border-bottom:1px solid #dad6cd;padding-bottom:22px}
h1{align-self:center;font-weight:500;font-size:84px;line-height:1.02;letter-spacing:-.022em;max-width:15ch;text-wrap:balance}
.row{display:grid;grid-template-columns:1fr 1fr 1fr;border-top:1px solid #161514}
.row div{padding-top:20px;font:400 22px/1.3 M;color:#161514}
.row b{display:block;font:500 15px/1 M;letter-spacing:.08em;text-transform:uppercase;color:#5c5a55;margin-bottom:10px}
</style></head><body>
<div class="k"><span>Mac · mac-coach</span><span>mac.innocloud.net</span></div>
<h1>A personal AI agent, built like infrastructure.</h1>
<div class="row">
  <div><b>Partitions</b>Separate Linux service users</div>
  <div><b>Health</b>W10 summaries stay on the machine</div>
  <div><b>Budget</b>$5 warning · $10/month cap</div>
</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
writeFileSync(new URL("../public/og.png", import.meta.url), await page.screenshot({ type: "png" }));
await browser.close();
console.log("og.png written (1200x630, provenance: render)");
