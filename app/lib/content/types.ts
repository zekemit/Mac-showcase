// Plain types for page content. Runtime validation lives in validate.ts (Zod), which only the
// server build and the unit tests import, so no schema code ships to the browser.

/** live = merged in Slices 0-3; slice4 = built and verified locally, not live; planned = Slice 4.5 spec. */
export type Status = "live" | "slice4" | "planned";

export const STATUS_LABEL: Record<Status, string> = {
  live: "Live",
  slice4: "Slice 4 · local",
  planned: "Planned",
};

export const STATUS_LONG: Record<Status, string> = {
  live: "Live: merged in Slices 0-3.",
  slice4: "Slice 4: built and verified locally; waiting on the live API key and human gate H4.1.",
  planned: "Planned: Slice 4.5 spec complete, not built.",
};

export type ArchNode = {
  id: string;
  label: string;
  sub: string;
  status: Status;
  /** Desktop box in the 1000 x 860 viewBox. */
  box: { x: number; y: number; w: number; h: number };
  /** Mobile grid area name. */
  area: string;
  role: string;
  runsAs?: string;
  permissions?: string;
  enforces: string;
  blocks?: string;
  failure?: string;
};

export type ArchEdge = { from: string; to: string; kind: "request" | "trace"; d: string };

export type TraceState = "pass" | "block" | "local" | "skip" | "info";

export type TraceStage = { key: string; label: string; state: TraceState; line: string; detail?: string };

export type TraceRun = { id: string; label: string; stages: TraceStage[]; outcome: string; outcomeState: TraceState };

export type Scenario = {
  id: string;
  tab: string;
  title: string;
  workload: string;
  status: Status;
  statusNote: string;
  summary: string;
  runs: TraceRun[];
};

export type RsiCandidate = {
  id: string;
  label: string;
  rules: number;
  splits: { visible: string; hidden: string; frozen: string };
  /** Cell indexes (0-29) that improved or regressed, for the 15/9/6 grid. */
  improved: number[];
  regressed: number[];
  gates: Array<{ name: string; value: string; pass: boolean }>;
  outcome: string;
  promotable: boolean;
  diff: string[];
};
