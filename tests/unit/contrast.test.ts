import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Parses the raw palette out of brand.tokens.css so the test fails if a token changes.
const css = readFileSync(new URL("../../app/styles/brand.tokens.css", import.meta.url), "utf8");
const darkAt = css.indexOf("@media (prefers-color-scheme: dark)");

function palette(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6});/gi)) out[m[1]!] = m[2]!.toLowerCase();
  return out;
}
const light = palette(css.slice(0, darkAt));
const dark = { ...light, ...palette(css.slice(darkAt)) };

function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function ratio(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS: Array<[fg: string, bg: string]> = [
  ["ink", "paper"], ["ink", "paper-1"], ["ink", "paper-2"],
  ["ink-muted", "paper"], ["ink-muted", "paper-1"], ["ink-muted", "paper-2"],
  ["vermilion", "paper"], ["vermilion", "paper-1"],
  ["signal-pass", "paper"], ["signal-pass", "paper-1"],
];

describe.each([["light", light], ["dark", dark]] as const)("%s palette (WCAG 2.2)", (_name, p) => {
  it.each(TEXT_PAIRS)("text %s on %s is at least 4.5:1", (fg, bg) => {
    expect(ratio(p[fg]!, p[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it("control borders are at least 3:1 against every surface (1.4.11)", () => {
    for (const bg of ["paper", "paper-1", "paper-2"]) expect(ratio(p["rule-strong"]!, p[bg]!)).toBeGreaterThanOrEqual(3);
  });

  it("text on a filled accent button is at least 4.5:1", () => {
    const onAccent = _name === "light" ? p["neutral-0"]! : p["paper"]!;
    expect(ratio(onAccent, p["vermilion"]!)).toBeGreaterThanOrEqual(4.5);
  });
});
