import { describe, expect, it } from "vitest";
import { EDGES, NODES, pathThrough } from "../../app/lib/content/architecture";
import { RSI_CANDIDATES, SPLIT, STATS } from "../../app/lib/content/page";
import { SCENARIOS } from "../../app/lib/content/scenarios";
import { validateAll } from "../../app/lib/content/validate";

describe("content schemas", () => {
  it("every content module passes its Zod schema", () => {
    expect(validateAll()).toBe(true);
  });

  it("the RSI split is the permanent 50/30/20 split of 30 tasks", () => {
    expect([SPLIT.visible, SPLIT.hidden, SPLIT.frozen]).toEqual([15, 9, 6]);
    expect(SPLIT.visible / 30).toBe(0.5);
  });

  it("a candidate with any failing gate is never promotable, and no candidate exceeds 10 rules", () => {
    for (const c of RSI_CANDIDATES) {
      expect(c.promotable).toBe(c.gates.every((g) => g.pass));
      expect(c.rules).toBeLessThanOrEqual(10);
    }
    expect(RSI_CANDIDATES.find((c) => c.id === "reject")?.promotable).toBe(false);
  });

  it("stats are exactly the dossier figures", () => {
    expect(STATS.map((s) => s.value)).toEqual(["875", "129/129", "0", "14/14", "12", "$5 / $10"]);
  });
});

describe("architecture data path", () => {
  const labels = (s: Set<string>) => [...s].sort();

  it("the guard path runs from the client through both partitions to Gemini, and never touches W10", () => {
    const p = pathThrough("guard");
    expect(labels(p.up)).toEqual(["cli", "core", "ipc", "partA", "partB"].sort());
    expect(labels(p.down)).toEqual(["gemini", "router"]);
    expect(p.nodes.has("w10")).toBe(false);
  });

  it("W10 has no downstream node: health output never reaches the guard, router or model", () => {
    const p = pathThrough("w10");
    expect(p.down.size).toBe(0);
    expect(p.nodes.has("guard")).toBe(false);
    expect(p.nodes.has("gemini")).toBe(false);
  });

  it("no request edge connects Partition A and Partition B", () => {
    const ab = EDGES.filter((e) => (e.from === "partA" && e.to === "partB") || (e.from === "partB" && e.to === "partA"));
    expect(ab).toHaveLength(0);
  });

  it("offline RSI edges are trace edges only, ending at the human gate", () => {
    const rsi = EDGES.filter((e) => e.to === "rsi" || e.from === "rsi");
    expect(rsi.every((e) => e.kind === "trace")).toBe(true);
    expect(pathThrough("rsi").down).toEqual(new Set(["gate"]));
  });

  it("every node is reachable from the client", () => {
    const reach = pathThrough("cli").down;
    for (const n of NODES) if (n.id !== "cli") expect(reach.has(n.id), n.id).toBe(true);
  });
});

describe("trace scenarios", () => {
  it("a blocked run never bills tokens or calls a model after the block", () => {
    for (const sc of SCENARIOS)
      for (const r of sc.runs) {
        const i = r.stages.findIndex((s) => s.state === "block");
        if (i < 0) continue;
        for (const later of r.stages.slice(i + 1)) expect(later.state, `${sc.id}/${r.id}/${later.key}`).not.toBe("pass");
        expect(r.outcomeState).toBe("block");
      }
  });

  it("the health run never routes to the cloud", () => {
    const run = SCENARIOS.find((s) => s.id === "health")?.runs.find((r) => r.id === "summary");
    expect(run?.stages.some((s) => /Gemini|store: false/.test(s.line))).toBe(false);
  });

  it("status labels match the dossier: W7/W8/W12 are Slice 4, W10 is live, RSI is planned", () => {
    const st = Object.fromEntries(SCENARIOS.map((s) => [s.id, s.status]));
    expect(st).toEqual({ socratic: "slice4", rubric: "slice4", health: "live", venture: "slice4", rsi: "planned" });
  });
});
