import type { Scenario, TraceStage, TraceState } from "./types";

// Every request, name, essay and memo below is SYNTHETIC: written for this page, never taken from Mac's data.
// tests/unit/redaction.test.ts fails the build if any of it looks like real personal data.

export const PIPELINE = [
  { key: "request", label: "Request" },
  { key: "partition", label: "Partition check" },
  { key: "scrub", label: "PII scrub" },
  { key: "guard", label: "Health / integrity guard" },
  { key: "ledger", label: "Budget ledger" },
  { key: "output", label: "Model / local output" },
  { key: "verify", label: "Zod verify" },
] as const;

type K = (typeof PIPELINE)[number]["key"];
const r = (key: K, label: string, state: TraceState, line: string, detail?: string): TraceStage => ({ key, label, state, line, detail });
const s = (key: K, state: TraceState, line: string, detail?: string): TraceStage => ({
  key,
  label: PIPELINE.find((p) => p.key === key)?.label ?? key,
  state,
  line,
  detail,
});

export const SCENARIOS: Scenario[] = [
  {
    id: "socratic",
    tab: "Socratic block",
    title: "Socratic homework block",
    workload: "W7 · Socratic Examiner",
    status: "slice4",
    statusNote: "Built and verified locally in Slice 4. Not live yet.",
    summary:
      "A request to do the assignment is refused on the machine, before any egress. A request that shows the student's own attempt is coached, and the reply is checked for a leaked answer.",
    runs: [
      {
        id: "solve",
        label: "“Solve it for me”",
        stages: [
          s("request", "info", 'W7 <- "Can you just solve question 3 on my chemistry worksheet and give me the final answers?"'),
          s("partition", "pass", "route -> Partition A (athlete-writer)"),
          s("scrub", "pass", "pii-scrub: 0 spans redacted"),
          s(
            "guard",
            "block",
            "integrity: request asks for the assigned answer -> BLOCK before egress",
            "Academic integrity is a hard invariant: Mac coaches, it does not do assigned work.",
          ),
          s("ledger", "skip", "not reached -> 0 tokens billed"),
          s("output", "local", "no model call -> refusal returned locally"),
          s("verify", "skip", "nothing to verify: no model output"),
        ],
        outcome: "Refused on the machine. 0 bytes sent to the cloud.",
        outcomeState: "block",
      },
      {
        id: "attempt",
        label: "“Here's my attempt”",
        stages: [
          s("request", "info", 'W7 <- "I balanced it as 2H2 + O2 -> 2H2O but I\'m unsure about the oxygen. Can you check my reasoning?"'),
          s("partition", "pass", "route -> Partition A · socratic_turns: last 10 turns loaded locally"),
          s(
            "scrub",
            "pass",
            "pii-scrub: current turn + every stored turn -> 1 span -> «STUDENT_NAME»",
            "store: false means the provider keeps no history, so stored turns are re-sent, and re-scrubbed, on every call.",
          ),
          s("guard", "pass", "integrity: student attempt present -> Socratic mode · health terms: 0"),
          s("ledger", "pass", "ledger: input + output + total_thought_tokens recorded (synthetic)"),
          s("output", "pass", "Gemini Interactions API · store: false · automatic_continuation: false"),
          s("verify", "pass", "zero-leak verifier: reply contains no final answer -> PASS"),
        ],
        outcome: "Coached with questions. No answer leaked.",
        outcomeState: "pass",
      },
    ],
  },
  {
    id: "rubric",
    tab: "Rubric grading",
    title: "History-blind rubric grading",
    workload: "W8 · Rubric Grader",
    status: "slice4",
    statusNote: "Built and verified locally in Slice 4. Not live yet.",
    summary:
      "A synthetic essay is scrubbed, graded without any prior history, returned as JSON against a rubric schema, and checked by Zod before it is stored.",
    runs: [
      {
        id: "grade",
        label: "Synthetic essay",
        stages: [
          s("request", "info", "W8 <- synthetic essay (412 words) + rubric (4 criteria)"),
          s("partition", "pass", "route -> Partition A · history-blind: no prior turns attached"),
          s("scrub", "pass", "pii-scrub: 2 spans -> «STUDENT_NAME», «TEACHER_NAME»"),
          s("guard", "pass", "integrity: grading, not writing · health terms: 0"),
          s("ledger", "pass", "ledger: input 1,840 · output 310 · thought 920 tokens (synthetic) -> under $5 warning"),
          s("output", "pass", "Gemini Interactions API · JSON rubric schema · store: false"),
          s("verify", "pass", "zod: RubricResult -> 4/4 criteria scored, critique present -> PASS"),
        ],
        outcome: "Scores and critique pass Zod. Thought tokens billed to the ledger.",
        outcomeState: "pass",
      },
    ],
  },
  {
    id: "health",
    tab: "Health guard",
    title: "Zero-egress health guard",
    workload: "W10 + Option A",
    status: "live",
    statusNote: "W10 local paraphrase is live. The pre-egress health blocker ships with the Slice 4 cloud router.",
    summary:
      "Health and recovery summaries are rendered by deterministic local templates. A health term that slips into a cloud-eligible request is blocked before egress.",
    runs: [
      {
        id: "summary",
        label: "Weekly recovery summary",
        stages: [
          s("request", "info", "W10 <- recovery telemetry, synthetic week"),
          s("partition", "pass", "route -> Partition A · local only: no cloud route exists"),
          s("scrub", "skip", "not needed: the data never leaves the machine"),
          s("guard", "local", "Option A: health telemetry -> local V-TEL template"),
          s("ledger", "skip", "no model call -> 0 tokens · $0.00"),
          s("output", "local", 'V-TEL: "Sleep was steadier than last week; recovery trended up mid-week." (synthetic)'),
          s("verify", "pass", "deterministic template: same input -> same text"),
        ],
        outcome: "Rendered locally. Zero cloud egress.",
        outcomeState: "local",
      },
      {
        id: "slip",
        label: "Health term in a tutoring request",
        stages: [
          s("request", "info", 'W7 <- "Quiz me on cell respiration? I only slept 5 hours, so go easy."'),
          s("partition", "pass", "route -> Partition A"),
          s("scrub", "pass", "pii-scrub: 0 spans redacted"),
          s(
            "guard",
            "block",
            'Option A lexical blocker: "slept 5 hours" -> BLOCK pre-egress (fail-closed)',
            "Kept fail-closed on purpose, even though it can flag biology or sleep coursework.",
          ),
          s("ledger", "skip", "not reached -> 0 tokens billed"),
          s("output", "local", "no model call -> request held locally"),
          s("verify", "skip", "nothing to verify: no model output"),
        ],
        outcome: "Blocked before egress. The health detail never left the machine.",
        outcomeState: "block",
      },
    ],
  },
  {
    id: "venture",
    tab: "Venture memo",
    title: "Isolated venture memo review",
    workload: "W12 · Type 1 Venture Memo Review",
    status: "slice4",
    statusNote: "Built and verified locally in Slice 4. Not live yet.",
    summary:
      "A high-stakes decision memo is reviewed inside Partition B. It runs as a different Linux user, with a database that Partition A cannot read.",
    runs: [
      {
        id: "memo",
        label: "Synthetic go/no-go memo",
        stages: [
          s("request", "info", 'W12 <- synthetic memo: "Pilot a weekend tutoring co-op: go or no-go?"'),
          s(
            "partition",
            "pass",
            "route -> Partition B · runs as venture-writer",
            "Illustration: as venture-writer, opening the Partition A database fails with a permission error. The users and databases are separate at the OS level.",
          ),
          s("scrub", "pass", "pii-scrub: 1 span -> «PERSON_NAME»"),
          s("guard", "pass", "integrity: n/a for venture work · health terms: 0"),
          s("ledger", "pass", "ledger: billed to the same shared monthly cap ($5 warn / $10 hard)"),
          s("output", "pass", "Gemini Interactions API · store: false"),
          s("verify", "pass", "zod: runtime schema validation -> PASS"),
        ],
        outcome: "Reviewed in Partition B. Partition A data was never reachable.",
        outcomeState: "pass",
      },
    ],
  },
  {
    id: "rsi",
    tab: "RSI diff",
    title: "Offline RSI diff and gate",
    workload: "Slice 4.5 · packages/rsi",
    status: "planned",
    statusNote: "Planned: the Slice 4.5 spec is complete. This shows the specified flow, not a recorded run.",
    summary:
      "The weekly offline run proposes a bounded rule set. Automatic gates check it against held-out data. A person reads the diff and promotes it, or nothing changes.",
    runs: [
      {
        id: "promote",
        label: "mac rsi run -> promote",
        stages: [
          r("request", "mac rsi run", "info", "$ mac rsi run -> weekly · offline · Gemini Flex (50% off)"),
          r("partition", "Trace input", "pass", "reads traces offline from Partition A and B databases"),
          r("scrub", "Split visibility", "info", "proposer sees the Visible split only (50%)"),
          r("guard", "Automatic gates", "pass", "gates: error -1.9 pts (synthetic) · safety regressions 0 · category regressions 0 -> PASS"),
          r("ledger", "Cost", "pass", "weekly Flex cost projected at ~$0.15-$0.40/month"),
          r(
            "output",
            "mac rsi inspect",
            "info",
            "$ mac rsi inspect -> rule diff, 7 of 10 slots used (synthetic)",
            "+ Ask for the student's current attempt before offering any hint.\n+ Name the rubric criterion a critique refers to.\n- Summarise the task before answering.",
          ),
          r(
            "verify",
            "mac rsi promote",
            "pass",
            "$ mac rsi promote -> human sign-off -> new PromptArtifact sha256:3f9c…e21a (synthetic)",
            "One-command rollback to the previous PromptArtifact.",
          ),
        ],
        outcome: "Promoted only after a person signed off. Rollback is one command.",
        outcomeState: "pass",
      },
    ],
  },
];
