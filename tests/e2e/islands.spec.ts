import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const errors: string[] = [];

async function hydrated(page: Page, section: string) {
  const island = page.locator(`${section} astro-island`);
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute("ssr", /.*/);
}

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
});

test.afterEach(() => {
  expect(errors, "console errors (CSP violations surface here)").toEqual([]);
});

test("security headers are served on every page", async ({ request }) => {
  for (const path of ["/", "/does-not-exist"]) {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).not.toContain("'unsafe-inline' 'self'"); // scripts are hash-pinned
    expect(h["strict-transport-security"]).toContain("max-age=63072000");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=()");
  }
  expect((await request.get("/does-not-exist")).status()).toBe(404);
});

test("first screen HUD answers inline without navigation", async ({ page }) => {
  const url = page.url();
  const hud = page.locator(".hud");
  const radios = hud.getByRole("radio");
  await expect(radios).toHaveCount(3);
  await radios.nth(2).check();
  await expect(hud.locator(".hud-verdict:visible")).toHaveCount(1);
  expect(page.url()).toBe(url);
});

test("architecture explorer: keyboard moves selection and updates the inspector", async ({ page }) => {
  await hydrated(page, "#architecture");
  const nodes = page.locator(".arch-node");
  await expect(nodes).toHaveCount(11);
  const inspector = page.locator("#arch-inspector-title");
  await expect(inspector).toContainText("Pre-egress guard");

  await nodes.first().focus();
  await expect(inspector).toContainText("Client / CLI");
  await page.keyboard.press("End");
  await expect(inspector).toContainText("Human CLI gate");
  await expect(nodes.last()).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(inspector).toContainText("Offline RSI engine");
  await expect(nodes.nth(9)).toHaveAttribute("aria-pressed", "true");

  // W10 output path never reaches the guard.
  await page.getByRole("button", { name: /Local V-TEL output/ }).click();
  await expect(page.getByRole("button", { name: /Pre-egress guard/ })).not.toHaveAttribute("data-on-path", /.*/);
});

test("trace simulator: tabs, stepping and outcome", async ({ page }) => {
  await hydrated(page, "#trace");
  const tabs = page.getByRole("tab");
  await expect(tabs).toHaveCount(5);
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(1)).toBeFocused();

  // Choosing a scenario starts its trace at stage 1.
  const trace = page.locator(".trace");
  await expect(trace.locator(".trace-line[data-reached]")).toHaveCount(1);
  await expect(trace.getByRole("button", { name: "Reset" })).toBeDisabled();
  await trace.getByRole("button", { name: "Next stage" }).click();
  await expect(trace.locator(".trace-line[data-reached]")).toHaveCount(2);
  for (let i = 0; i < 5; i++) await trace.getByRole("button", { name: "Next stage" }).click();
  await expect(trace.locator(".trace-outcome[data-done]")).toBeVisible();
  await expect(trace.getByRole("button", { name: "Next stage" })).toBeDisabled();
});

test.describe("reduced motion", () => {
  test.use({ colorScheme: "dark", reducedMotion: "reduce" });
  test("Play becomes Show full trace", async ({ page }) => {
    await hydrated(page, "#trace");
    const trace = page.locator(".trace");
    await trace.getByRole("button", { name: "Reset" }).click();
    await trace.getByRole("button", { name: "Show full trace" }).click();
    await expect(trace.locator(".trace-line[data-reached]")).toHaveCount(7);
  });
});

test("RSI gate: rejected candidate is never promotable", async ({ page }) => {
  await hydrated(page, "#rsi");
  const rsi = page.locator(".rsi");
  const radios = rsi.getByRole("radio");
  await radios.nth(1).check();
  await expect(rsi).toHaveAttribute("data-candidate", "reject");
  await expect(rsi.locator(".rsi-outcome")).not.toHaveAttribute("data-promotable", /.*/);
  await expect(rsi.locator(".rsi-cell[data-cell='worse']").first()).toBeVisible();
  await radios.nth(0).check();
  await expect(rsi.locator(".rsi-outcome")).toHaveAttribute("data-promotable", "");
});

test("no horizontal overflow and no axe violations after hydration", async ({ page }) => {
  for (const s of ["#architecture", "#trace", "#rsi"]) await hydrated(page, s);
  const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw).toBeLessThanOrEqual(vw);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});
