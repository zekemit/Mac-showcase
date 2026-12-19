import type { ArchEdge, ArchNode } from "./types";

// Every field below comes from the public dossier. A missing optional field renders as "Not published":
// it is never filled in by guesswork.

const col = (c: 1 | 2 | 3 | 4 | 5) => 100 + (c - 1) * 200 - 92;
const row = (r: number) => 12 + (r - 1) * 128;
const box = (c: 1 | 2 | 3 | 4 | 5, r: number) => ({ x: col(c), y: row(r), w: 184, h: 100 });

export const VIEWBOX = { w: 1000, h: 920 } as const;

export const NODES: ArchNode[] = [
  {
    id: "cli",
    label: "Client / CLI",
    sub: "mTLS client",
    status: "live",
    box: box(3, 1),
    area: "cli",
    role: "Where every request enters Mac.",
    permissions: "Presents a client certificate issued by Mac's private CA.",
    enforces: "Mutual TLS on every call to the Core API.",
  },
  {
    id: "core",
    label: "Core API",
    sub: "mTLS + private CA",
    status: "live",
    box: box(3, 2),
    area: "core",
    role: "Mutual-TLS authenticated API layer in front of both partitions.",
    runsAs: "core-api (dedicated Linux service user)",
    permissions: "Reaches the partitions only through setgid IPC sockets on a strict allowlist.",
    enforces: "Mutual-TLS authentication and strict IPC allowlists.",
    blocks: "Callers without a certificate from the private CA, and IPC calls outside the allowlist.",
  },
  {
    id: "ipc",
    label: "IPC socket",
    sub: "setgid directory",
    status: "live",
    box: box(3, 3),
    area: "ipc",
    role: "The only path from the Core API into a partition.",
    permissions:
      "Shared IPC directories are setgid, so files created in them keep the shared group. This handles Linux's group-inheritance difference from macOS.",
    enforces: "Strict IPC allowlist per partition.",
  },
  {
    id: "partA",
    label: "Partition A",
    sub: "athlete-writer",
    status: "live",
    box: box(2, 4),
    area: "partA",
    role: "Personal and academic data: coaching, focus, health and recovery.",
    runsAs: "athlete-writer (separate Linux service user)",
    permissions: "Own SQLite database, unreadable by Partition B. API keys in a 0700 directory.",
    enforces: "Academic integrity (Socratic coaching only) and zero health egress.",
    blocks: "Reads from the Partition B user: the databases are mutually unreadable at the OS level.",
  },
  {
    id: "partB",
    label: "Partition B",
    sub: "venture-writer",
    status: "slice4",
    box: box(4, 4),
    area: "partB",
    role: "Venture and business data, including W12 memo review.",
    runsAs: "venture-writer (separate Linux service user)",
    permissions: "Own SQLite database, unreadable by Partition A. API keys in a 0700 directory.",
    enforces: "OS-level isolation from Partition A.",
    blocks: "Reads from the Partition A user.",
  },
  {
    id: "w10",
    label: "Local V-TEL output",
    sub: "W10 · zero cloud egress",
    status: "live",
    box: box(1, 5),
    area: "w10",
    role: "Health and recovery paraphrase, rendered on the machine.",
    runsAs: "Inside Partition A",
    enforces: "Deterministic V-TEL templates. There is no cloud route for health or recovery telemetry.",
    blocks: "Any cloud model call or embedding batch carrying health telemetry (Option A).",
    failure: "Fail-closed: the data is blocked rather than sent.",
  },
  {
    id: "guard",
    label: "Pre-egress guard",
    sub: "PII · health · integrity",
    status: "slice4",
    box: box(3, 5),
    area: "guard",
    role: "Every cloud-eligible request (W7, W8, W12) passes here before anything leaves the machine.",
    permissions: "Reads a local 0600 PII redaction list.",
    enforces:
      "Fail-closed PII scrubbing before every API call, the Option A health blocker, and the academic-integrity check.",
    blocks: "Personal identifiers, health and telemetry terms, and requests to do assigned work.",
    failure:
      "Fail-closed. The lexical health check can also flag biology or sleep coursework; that cost is accepted on purpose.",
  },
  {
    id: "router",
    label: "Cloud router + ledger",
    sub: "$5 warn · $10 cap",
    status: "slice4",
    box: box(3, 6),
    area: "router",
    role: "Task-based routing to the model, with every call billed to one shared monthly ledger.",
    enforces:
      "Tracks input, output and total_thought_tokens against a $5/month soft warning and a $10/month hard cap.",
    blocks:
      "Retries on the official block codes (safety, jailbreak, prohibited_content, blocklist) and on empty outputs.",
    failure: "Refusals are non-retryable. Their cost is estimated conservatively and billed to the cap.",
  },
  {
    id: "gemini",
    label: "Gemini Interactions API",
    sub: "store: false",
    status: "slice4",
    box: box(3, 7),
    area: "gemini",
    role: "Paid-tier Gemini through @google/genai (3.8.0 or later).",
    enforces:
      "store: false (zero retention) and automatic_continuation: false on every call. Multi-turn context is rebuilt locally, so conversation state never lives with the provider.",
  },
  {
    id: "rsi",
    label: "Offline RSI engine",
    sub: "Slice 4.5",
    status: "planned",
    box: box(4, 7),
    area: "rsi",
    role: "Weekly, offline prompt and playbook evolution (GEPA + StarHarness) on Gemini Flex.",
    enforces:
      "At most 10 task-agnostic rules. A permanent 50% Visible / 30% Hidden / 20% Frozen Safety split. Anchored to external ground truth, not self-grading.",
    blocks: "Candidates without a 1.5-point error reduction, or with any safety or category regression.",
    failure: "Rejected candidates are blocked automatically, before human review.",
  },
  {
    id: "gate",
    label: "Human CLI gate",
    sub: "prompt registry",
    status: "planned",
    box: box(5, 6),
    area: "gate",
    role: "The only way a prompt change reaches production.",
    permissions: "Prompts are immutable, SHA-256 content-addressed PromptArtifact JSON files.",
    enforces: "Explicit human sign-off: mac rsi inspect, then mac rsi promote.",
    failure: "One-command rollback to the previous PromptArtifact.",
  },
];

export const EDGES: ArchEdge[] = [
  { from: "cli", to: "core", kind: "request", d: "M500 112 V140" },
  { from: "core", to: "ipc", kind: "request", d: "M500 240 V268" },
  { from: "ipc", to: "partA", kind: "request", d: "M500 368 V382 H300 V396" },
  { from: "ipc", to: "partB", kind: "request", d: "M500 368 V382 H700 V396" },
  { from: "partA", to: "w10", kind: "request", d: "M300 496 V510 H100 V524" },
  { from: "partA", to: "guard", kind: "request", d: "M300 496 V510 H500 V524" },
  { from: "partB", to: "guard", kind: "request", d: "M700 496 V510 H500 V524" },
  { from: "guard", to: "router", kind: "request", d: "M500 624 V652" },
  { from: "router", to: "gemini", kind: "request", d: "M500 752 V780" },
  { from: "partA", to: "rsi", kind: "trace", d: "M260 496 V904 H700 V880" },
  { from: "partB", to: "rsi", kind: "trace", d: "M740 496 V780" },
  { from: "rsi", to: "gate", kind: "trace", d: "M792 830 H900 V752" },
];

export const DEFAULT_NODE = "guard";

/** Nodes and edges on the data path through `id`: everything upstream plus everything downstream. */
export function pathThrough(
  id: string,
  edges: ArchEdge[] = EDGES,
): { nodes: Set<string>; edges: Set<number>; up: Set<string>; down: Set<string> } {
  const nodes = new Set<string>([id]);
  const used = new Set<number>();
  const up = new Set<string>();
  const down = new Set<string>();
  const walk = (start: string, dir: "up" | "down") => {
    const seen = dir === "up" ? up : down;
    const stack = [start];
    while (stack.length) {
      const cur = stack.pop() as string;
      edges.forEach((e, i) => {
        const hit = dir === "down" ? e.from === cur : e.to === cur;
        if (!hit) return;
        used.add(i);
        const next = dir === "down" ? e.to : e.from;
        nodes.add(next);
        if (!seen.has(next)) {
          seen.add(next);
          stack.push(next);
        }
      });
    }
  };
  walk(id, "up");
  walk(id, "down");
  return { nodes, edges: used, up, down };
}

export const SPEC_SHEET: Array<{ k: string; v: string }> = [
  { k: "Language", v: "TypeScript monorepo (pnpm)" },
  { k: "Runtime", v: "Node.js v24 with built-in node:sqlite" },
  { k: "Validation", v: "Zod runtime schemas" },
  { k: "Tests", v: "Vitest" },
  { k: "Host", v: "Dedicated Ubuntu Linux mini-server, 12 managed systemd units and timers; a macOS launchd generator is kept in sync" },
  { k: "Embeddings", v: "gemini-embedding-001, 1024-dim normalized, stored locally as 256-dim int8" },
  { k: "Prompts", v: "Immutable SHA-256 content-addressed PromptArtifact JSON for audit and rollback" },
  {
    k: "Packages",
    v: "packages/router, packages/db, packages/schemas, packages/context-graph, packages/harness, services/core-api, services/athlete-writer, services/venture-writer",
  },
];
