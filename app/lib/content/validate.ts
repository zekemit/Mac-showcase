import { z } from "zod";
import { EDGES, NODES, VIEWBOX } from "./architecture";
import { CAPABILITIES, HUD, INVARIANTS, RSI_CANDIDATES, ROADMAP, SPLIT, STATS } from "./page";
import { PIPELINE, SCENARIOS } from "./scenarios";

const status = z.enum(["live", "slice4", "planned"]);
const text = z.string().trim().min(1);
const state = z.enum(["pass", "block", "local", "skip", "info"]);

export const NodeSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9]+$/),
  label: text,
  sub: text,
  status,
  box: z.object({ x: z.number().min(0), y: z.number().min(0), w: z.number().positive(), h: z.number().positive() }).refine((b) => b.x + b.w <= VIEWBOX.w && b.y + b.h <= VIEWBOX.h, "box outside viewBox"),
  area: text,
  role: text,
  runsAs: text.optional(),
  permissions: text.optional(),
  enforces: text,
  blocks: text.optional(),
  failure: text.optional(),
});

export const ScenarioSchema = z.object({
  id: text,
  tab: z.string().max(18),
  title: text,
  workload: text,
  status,
  statusNote: text,
  summary: text,
  runs: z
    .array(
      z.object({
        id: text,
        label: text,
        stages: z.array(z.object({ key: z.enum(PIPELINE.map((p) => p.key) as [string, ...string[]]), label: text, state, line: text, detail: text.optional() })).length(PIPELINE.length),
        outcome: text,
        outcomeState: state,
      }),
    )
    .min(1)
    .max(2),
});

export const CandidateSchema = z.object({
  id: text,
  label: text,
  rules: z.number().int().min(0).max(10), // the 10-rule cap is an invariant of the spec
  splits: z.object({ visible: text, hidden: text, frozen: text }),
  improved: z.array(z.number().int().min(0).max(29)),
  regressed: z.array(z.number().int().min(0).max(29)),
  gates: z.array(z.object({ name: text, value: text, pass: z.boolean() })).length(4),
  outcome: text,
  promotable: z.boolean(),
  diff: z.array(text).min(1),
});

/** Throws on the first broken rule; called from the page frontmatter and the unit tests. */
export function validateAll() {
  z.array(NodeSchema).parse(NODES);
  const ids = new Set(NODES.map((n) => n.id));
  for (const e of EDGES) if (!ids.has(e.from) || !ids.has(e.to)) throw new Error(`edge ${e.from}->${e.to} names an unknown node`);
  z.array(ScenarioSchema).length(5).parse(SCENARIOS);
  for (const sc of SCENARIOS) for (const r of sc.runs) r.stages.forEach((st, i) => { if (st.key !== PIPELINE[i].key) throw new Error(`${sc.id}/${r.id}: stage ${i} is ${st.key}`); });
  z.array(CandidateSchema).length(2).parse(RSI_CANDIDATES);
  for (const c of RSI_CANDIDATES) {
    const promotable = c.gates.every((g) => g.pass);
    if (promotable !== c.promotable) throw new Error(`candidate ${c.id}: promotable must equal "all gates pass"`);
  }
  if (SPLIT.visible + SPLIT.hidden + SPLIT.frozen !== 30) throw new Error("split must total 30 tasks");
  z.array(z.object({ id: text, label: text, prompt: text, route: z.array(text).length(3), verdict: text, state: z.enum(["block", "local", "pass"]), status })).length(3).parse(HUD);
  z.array(z.object({ n: text, title: text, body: text, tag: text })).length(5).parse(INVARIANTS);
  z.array(z.object({ value: text, label: text, note: z.string() })).length(6).parse(STATS);
  z.array(z.object({ name: text, workload: text, partition: text, does: text, status, route: text })).min(1).parse(CAPABILITIES);
  z.array(z.object({ n: text, title: text, body: text, current: z.boolean() })).parse(ROADMAP);
  return true;
}
