import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ArchitectureExplorer from "../../app/components/islands/ArchitectureExplorer";
import RsiGate from "../../app/components/islands/RsiGate";
import TraceSimulator from "../../app/components/islands/TraceSimulator";

// R-TIER-04: deterministic SSR. Rendering twice must give byte-identical HTML, and nothing
// time- or locale-dependent may reach the markup.
describe.each([
  ["ArchitectureExplorer", ArchitectureExplorer],
  ["TraceSimulator", TraceSimulator],
  ["RsiGate", RsiGate],
] as const)("%s", (_name, C) => {
  it("renders identically twice", () => {
    const a = renderToString(createElement(C));
    const b = renderToString(createElement(C));
    expect(a.length).toBeGreaterThan(500);
    expect(a).toBe(b);
  });

  it("uses no inline event-handler attributes in SSR output", () => {
    expect(renderToString(createElement(C))).not.toMatch(/\son[a-z]+=/);
  });
});
