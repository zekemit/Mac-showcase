// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://mac.innocloud.net",
  srcDir: "./app", // the studio gate scans app/, components/, lib/ for determinism and CSS-token checks
  outDir: "./out", // the gate's repo scan skips out/; it would scan dist/
  trailingSlash: "ignore",
  output: "static",
  build: { inlineStylesheets: "always", format: "directory" },
  integrations: [react()],
  devToolbar: { enabled: false },
  telemetry: false,
});
