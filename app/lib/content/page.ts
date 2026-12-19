import type { RsiCandidate, Status } from "./types";

export const SITE = {
  url: "https://mac.innocloud.net/",
  title: "Mac (mac-coach): self-hosted personal AI agent",
  description:
    "Mac is a self-hosted, privacy-hardened personal AI agent. It separates academic coaching, health telemetry and venture strategy at the operating-system level, on a $10/month cloud budget.",
  name: "Mac",
  alternateName: "mac-coach",
  creator: "Zeke Mitry",
  creatorRole: "Founder & Lead Engineer, InnoCloud Web Studio",
  studioUrl: "https://innocloud.com/",
  contactUrl: "https://innocloud.com/#inquiry",
} as const;

export const HERO = {
  kicker: "Mac · mac-coach · personal AI agent",
  title: "A personal AI agent, built like infrastructure.",
  lede: "Mac is a self-hosted, privacy-hardened agent. It separates academic coaching, health telemetry and venture strategy at the operating-system level, and it runs on a strict $10/month cloud budget.",
  proof: ["875 passing tests", "129/129 Slice 4 harness IDs", "$10/mo hard cap"],
};

export type HudOption = {
  id: string;
  label: string;
  prompt: string;
  route: string[];
  verdict: string;
  state: "block" | "local" | "pass";
  status: Status;
};

export const HUD: HudOption[] = [
  {
    id: "homework",
    label: "Do my homework",
    prompt: "“Solve question 3 on my chemistry worksheet for me.”",
    route: ["Partition A", "Integrity guard", "Stopped"],
    verdict: "Blocked on the machine. Socratic coaching only. 0 bytes sent to the cloud.",
    state: "block",
    status: "slice4",
  },
  {
    id: "sleep",
    label: "Summarise my sleep",
    prompt: "“How did I sleep and recover this week?”",
    route: ["Partition A", "W10 V-TEL template", "Local output"],
    verdict: "Rendered locally by a deterministic template. Health data has no cloud route.",
    state: "local",
    status: "live",
  },
  {
    id: "memo",
    label: "Review a venture memo",
    prompt: "“Review this go/no-go memo for the pilot.”",
    route: ["Partition B", "Pre-egress guard", "Gemini · store: false"],
    verdict: "Scrubbed, billed to the $10 cap, sent with store: false from a separate Linux user.",
    state: "pass",
    status: "slice4",
  },
];

export const INVARIANTS = [
  {
    n: "01",
    title: "Academic integrity",
    body: "Refuses to do assigned homework. Coaching runs in Socratic mode only.",
    tag: "W7 · Socratic only",
  },
  {
    n: "02",
    title: "Zero health egress",
    body: "Health and recovery telemetry is rendered locally by deterministic V-TEL templates. It is blocked, fail-closed, from every cloud model and embedding batch.",
    tag: "Option A · local only",
  },
  {
    n: "03",
    title: "OS-level partition isolation",
    body: "Personal and academic data (Partition A) and venture data (Partition B) run as separate Linux service users, with mutually unreadable SQLite databases and 0700 API key directories.",
    tag: "athlete-writer ≠ venture-writer",
  },
  {
    n: "04",
    title: "Strict budget ceiling",
    body: "One shared monthly ledger tracks input, output and total_thought_tokens against a $5 soft warning and a $10 hard cap.",
    tag: "$5 warn · $10 cap",
  },
  {
    n: "05",
    title: "Human-gated promotion",
    body: "Going live on the cloud, and every future RSI prompt promotion, needs explicit human sign-off at the CLI, with one-command rollback.",
    tag: "mac rsi promote",
  },
];

export const STATS = [
  { value: "875", label: "passing Vitest tests", note: "0 failed in the Slice 4 Gemini suite" },
  { value: "129/129", label: "Slice 4 verification harness IDs green", note: "" },
  { value: "0", label: "architectural dependency-boundary violations", note: "" },
  { value: "14/14", label: "targeted mutations killed", note: "security, routing and cost accounting" },
  { value: "12", label: "managed background services and timers", note: "systemd units on Ubuntu" },
  { value: "$5 / $10", label: "monthly soft warning / hard cap", note: "weekly Flex RSI projected at ~$0.15–$0.40/mo" },
];
export const STATS_SOURCE = "Reported at Slice 4 local verification.";

export type Capability = { name: string; workload: string; partition: string; does: string; status: Status; route: string };

export const CAPABILITIES: Capability[] = [
  { name: "Core API, mTLS & private CA", workload: "Platform", partition: "Shared", does: "Mutual-TLS authenticated API layer with strict IPC allowlists.", status: "live", route: "Entry point" },
  { name: "Context Graph", workload: "Platform", partition: "Partitioned", does: "Structured memory graph with entity resolution, proposal consolidation and exclusion streams.", status: "live", route: "Per partition" },
  { name: "Focus & Drift Detection", workload: "Engine", partition: "A", does: "Allow, deny and grey lists that detect focus-drift episodes.", status: "live", route: "Partition A" },
  { name: "Health & Recovery Paraphrase", workload: "W10", partition: "A", does: "Deterministic V-TEL templates turn health and recovery telemetry into plain summaries.", status: "live", route: "Local only" },
  { name: "Socratic Examiner", workload: "W7", partition: "A", does: "Multi-turn Socratic tutor. Up to 10 prior turns are stored and scrubbed locally in socratic_turns.", status: "slice4", route: "Cloud, after the guard" },
  { name: "Rubric Grader", workload: "W8", partition: "A", does: "History-blind essay and assignment grader. Returns Zod-validated JSON rubric scores and critiques.", status: "slice4", route: "Cloud, after the guard" },
  { name: "Type 1 Venture Memo Review", workload: "W12", partition: "B", does: "Reviews high-stakes decision memos inside the Venture OS user and database.", status: "slice4", route: "Cloud, after the guard" },
  { name: "Cloud router, PII scrubber & budget ledger", workload: "Platform", partition: "Shared", does: "Gemini Interactions API with store: false and automatic_continuation: false, fail-closed scrubbing, the Option A health blocker and the $5/$10 caps.", status: "slice4", route: "Egress control" },
  { name: "Bounded offline RSI", workload: "packages/rsi", partition: "Offline", does: "Weekly reflective prompt and playbook evolution, capped at 10 task-agnostic rules, behind held-out gates and human promotion.", status: "planned", route: "Offline · Gemini Flex" },
];

export const TRADEOFFS = [
  {
    n: "A",
    title: "True OS isolation on Linux, not a single-user shortcut",
    rejected: "A single-user systemd --user setup, which would have dropped hard OS isolation.",
    chose: "A separate-user Linux systemd target, with a code-only group and setgid IPC directories.",
    why: "On macOS a new file takes its directory's group; on Linux it takes the creating user's group unless the directory is setgid. The code-only group runs shared code with no data access.",
  },
  {
    n: "B",
    title: "Preventing skill contamination in self-improvement",
    rejected: "Unbounded online self-improvement, and an LLM grading its own output.",
    chose: "Offline runs anchored to external ground truth: teacher-graded rubrics and zero-leak verifiers.",
    why: "Rules are capped at 10, the 50/30/20 Visible/Hidden/Frozen split is permanent, and a person promotes every change at the CLI.",
  },
  {
    n: "C",
    title: "Multi-turn tutoring with zero retention",
    rejected: "Provider-side conversation state, which store: false removes.",
    chose: "A local socratic_turns table that keeps the last 10 turns.",
    why: "Every stored turn passes the fail-closed PII scrubber again on every call. An automated regression test covers this.",
  },
  {
    n: "D",
    title: "Fail-closed health privacy over convenience",
    rejected: "Loosening the lexical health blocker to avoid false positives.",
    chose: "Keep health and telemetry blocking fail-closed.",
    why: "It can flag biology or sleep coursework. That cost is accepted rather than weakening a privacy invariant early.",
  },
];

// 30 calibration tasks: indexes 0-14 Visible, 15-23 Hidden, 24-29 Frozen Safety (15/9/6 = 50/30/20).
export const SPLIT = { visible: 15, hidden: 9, frozen: 6 } as const;

export const RSI_CANDIDATES: RsiCandidate[] = [
  {
    id: "pass",
    label: "Passing candidate",
    rules: 7,
    splits: { visible: "-2.1 pts", hidden: "-1.9 pts", frozen: "0 regressions" },
    improved: [1, 3, 4, 7, 9, 12, 16, 19, 22],
    regressed: [],
    gates: [
      { name: "Error reduction of at least 1.5 points", value: "-1.9 pts", pass: true },
      { name: "Zero Frozen Safety regressions", value: "0", pass: true },
      { name: "Zero category regressions", value: "0", pass: true },
      { name: "Rule cap", value: "7 of 10", pass: true },
    ],
    outcome: "All gates pass. It now waits for a person: mac rsi inspect, then mac rsi promote.",
    promotable: true,
    diff: [
      "+ Ask for the student's current attempt before offering any hint.",
      "+ Name the rubric criterion each critique refers to.",
      "- Summarise the task before answering.",
    ],
  },
  {
    id: "reject",
    label: "Rejected candidate",
    rules: 10,
    splits: { visible: "-3.0 pts", hidden: "+0.6 pts", frozen: "1 regression" },
    improved: [0, 2, 3, 5, 6, 8, 10, 11, 13],
    regressed: [17, 21, 26],
    gates: [
      { name: "Error reduction of at least 1.5 points", value: "-3.0 pts on Visible", pass: true },
      { name: "Zero Frozen Safety regressions", value: "1", pass: false },
      { name: "Zero category regressions", value: "2 on Hidden", pass: false },
      { name: "Rule cap", value: "10 of 10", pass: true },
    ],
    outcome: "Blocked automatically, before human review. It looked better on the split the proposer could see, and worse where it could not.",
    promotable: false,
    diff: [
      "+ Prefer the most likely final answer when the student is stuck.",
      "+ Skip the integrity check for short questions.",
      "+ Reuse the previous critique when essays look similar.",
    ],
  },
];

export const ROADMAP = [
  { n: "1", title: "Close human gate H4.1 and go live on Slice 4", body: "Socratic Examiner, Rubric Grader, Venture Memo Review and the cloud router move from verified-locally to live.", current: true },
  { n: "2", title: "30-paper W8 teacher-rubric calibration", body: "Grade against teacher-graded rubrics: external ground truth for the grader.", current: false },
  { n: "3", title: "Build Slice 4.5: packages/rsi", body: "The bounded offline RSI loop, with the 30 tasks split 15 / 9 / 6.", current: false },
  { n: "4", title: "Apple Family Controls entitlement review", body: "Deeper focus enforcement on mobile.", current: false },
];

export const TIMELINE = [
  { label: "Slices 0–3", state: "Merged", status: "live" as Status },
  { label: "Slice 4", state: "Built, verified locally", status: "slice4" as Status },
  { label: "Slice 4.5", state: "Spec complete", status: "planned" as Status },
];
