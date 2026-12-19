import { useState } from "react";
import { RSI_CANDIDATES, SPLIT } from "../../lib/content/page";

const ROWS = [
  { key: "visible", label: "Visible", pct: "50%", count: SPLIT.visible, start: 0, note: "The proposer sees these tasks." },
  { key: "hidden", label: "Hidden", pct: "30%", count: SPLIT.hidden, start: SPLIT.visible, note: "Held out. The proposer never sees them." },
  { key: "frozen", label: "Frozen Safety", pct: "20%", count: SPLIT.frozen, start: SPLIT.visible + SPLIT.hidden, note: "Safety set. Permanent, never tuned on." },
] as const;

export default function RsiGate() {
  const [id, setId] = useState(RSI_CANDIDATES[0].id);
  const c = RSI_CANDIDATES.find((x) => x.id === id) ?? RSI_CANDIDATES[0];

  return (
    <div className="rsi" data-candidate={c.id}>
      <fieldset className="rsi-pick">
        <legend className="label">Candidate</legend>
        {RSI_CANDIDATES.map((x) => (
          <label key={x.id} className="seg seg-radio">
            <input type="radio" name="rsi-candidate" value={x.id} checked={x.id === id} onChange={() => setId(x.id)} />
            {x.label}
          </label>
        ))}
      </fieldset>

      <div className="rsi-grid">
        <div className="rsi-split">
          <p className="label">30 calibration tasks · 15 / 9 / 6</p>
          {ROWS.map((r) => (
            <div key={r.key} className="rsi-row" data-split={r.key}>
              <div className="rsi-row-head">
                <span className="rsi-row-name">{r.label}</span>
                <span className="mono-sub">
                  {r.pct} · {r.count} tasks · {c.splits[r.key]}
                </span>
              </div>
              <ul className="rsi-cells" aria-label={`${r.label} split: ${r.count} tasks`}>
                {Array.from({ length: r.count }, (_, k) => {
                  const idx = r.start + k;
                  const state = c.regressed.includes(idx) ? "worse" : c.improved.includes(idx) ? "better" : "same";
                  return (
                    <li key={idx} className="rsi-cell" data-cell={state}>
                      <span className="sr-only">{`Task ${idx + 1}: ${state === "worse" ? "regressed" : state === "better" ? "improved" : "unchanged"}`}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="rsi-row-note">{r.note}</p>
            </div>
          ))}
          <p className="rsi-legend" aria-hidden="true">
            <span data-cell="better" className="rsi-cell" /> improved
            <span data-cell="same" className="rsi-cell" /> unchanged
            <span data-cell="worse" className="rsi-cell" /> regressed
          </p>

          <div className="rsi-meter">
            <p className="label">Rule cap · {c.rules} of 10 slots</p>
            <ol className="rsi-slots" aria-hidden="true">
              {Array.from({ length: 10 }, (_, k) => (
                <li key={k} data-used={k < c.rules ? "" : undefined} />
              ))}
            </ol>
          </div>
        </div>

        <div className="rsi-verdict">
          <p className="label">Automatic gates</p>
          <ul className="rsi-gates">
            {c.gates.map((g) => (
              <li key={g.name} data-pass={g.pass ? "" : undefined}>
                <span className="state" data-state={g.pass ? "pass" : "block"}>
                  {g.pass ? "Pass" : "Block"}
                </span>
                <span className="rsi-gate-name">{g.name}</span>
                <span className="mono">{g.value}</span>
              </li>
            ))}
          </ul>
          <div className="rsi-outcome" data-promotable={c.promotable ? "" : undefined} aria-live="polite">
            <p className="label">{c.promotable ? "Awaiting human promotion" : "Auto-blocked"}</p>
            <p>{c.outcome}</p>
          </div>
          <pre className="cli" aria-label="mac rsi inspect output, synthetic">
            <code>
              {[`$ mac rsi inspect   # synthetic`, ...c.diff, c.promotable ? "$ mac rsi promote   # needs a person" : "# no promotion possible: candidate blocked"].join("\n")}
            </code>
          </pre>
        </div>
      </div>
      <p className="footnote">
        Candidates, scores and rules here are synthetic. The spec fixes the 1.5-point threshold, the zero-regression gates, the 10-rule cap
        and the 50/30/20 split. Which split the 1.5-point threshold is measured on is not published.
      </p>
    </div>
  );
}
