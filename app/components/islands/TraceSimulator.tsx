import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SCENARIOS } from "../../lib/content/scenarios";
import StatusChip, { StateChip } from "../StatusChip";

/** Autoplay cadence. Under prefers-reduced-motion, Play is replaced by "Show full trace". */
const STEP_MS = 1400;

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

export default function TraceSimulator() {
  const [si, setSi] = useState(0);
  const [ri, setRi] = useState(0);
  // Server render shows the first trace in full, so the page reads without JavaScript.
  const [step, setStep] = useState(SCENARIOS[0].runs[0].stages.length - 1);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const scenario = SCENARIOS[si];
  const run = scenario.runs[Math.min(ri, scenario.runs.length - 1)];
  const last = run.stages.length - 1;
  const done = step >= last;
  const current = run.stages[step];

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((v) => Math.min(last, v + 1)), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, step, last]);

  useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  const choose = (nextSi: number, nextRi = 0) => {
    setPlaying(false);
    setSi(nextSi);
    setRi(nextRi);
    setStep(0);
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = SCENARIOS.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    choose(next);
    tabs.current[next]?.focus();
  };

  const play = () => {
    if (reduce) {
      setStep(last);
      return;
    }
    if (playing) {
      setPlaying(false);
      return;
    }
    if (done) setStep(0);
    setPlaying(true);
  };

  return (
    <div className="trace">
      <div className="trace-tabs" role="tablist" aria-label="Trace scenarios">
        {SCENARIOS.map((sc, i) => (
          <button
            key={sc.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`trace-tab-${sc.id}`}
            aria-selected={i === si}
            aria-controls="trace-panel"
            tabIndex={i === si ? 0 : -1}
            className="trace-tab"
            onClick={() => choose(i)}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            <span className="trace-tab-n">{String(i + 1).padStart(2, "0")}</span>
            {sc.tab}
          </button>
        ))}
      </div>

      <div className="trace-panel" id="trace-panel" role="tabpanel" aria-labelledby={`trace-tab-${scenario.id}`}>
        <div className="trace-head">
          <div>
            <h3 className="trace-title">{scenario.title}</h3>
            <p className="mono-sub">{scenario.workload}</p>
          </div>
          <StatusChip status={scenario.status} />
        </div>
        <p className="trace-summary">{scenario.summary}</p>
        <p className="trace-note">{scenario.statusNote}</p>

        {scenario.runs.length > 1 ? (
          <div className="trace-runs" role="group" aria-label="Request variant">
            {scenario.runs.map((r, i) => (
              <button key={r.id} type="button" className="seg" aria-pressed={i === ri} onClick={() => choose(si, i)}>
                {r.label}
              </button>
            ))}
          </div>
        ) : null}

        <ol className="trace-rail" aria-hidden="true">
          {run.stages.map((st, i) => (
            <li key={st.key} data-state={st.state} data-reached={i <= step ? "" : undefined} data-current={i === step ? "" : undefined}>
              <span className="trace-rail-n">{i + 1}</span>
              <span className="trace-rail-label">{st.label}</span>
            </li>
          ))}
        </ol>

        <ol className="trace-log" aria-label={`Trace for ${run.label}`}>
          {run.stages.map((st, i) => (
            <li key={st.key} className="trace-line" data-state={st.state} data-reached={i <= step ? "" : undefined} data-current={i === step ? "" : undefined}>
              <span className="trace-line-label">
                <span className="trace-line-n">{i + 1}</span>
                {st.label}
              </span>
              {i <= step ? (
                <>
                  <StateChip state={st.state} />
                  <code className="trace-line-text">{st.line}</code>
                  {st.detail ? <span className="trace-line-detail">{st.detail}</span> : null}
                </>
              ) : (
                <span className="trace-line-pending">Pending</span>
              )}
            </li>
          ))}
        </ol>

        <div className="trace-outcome" data-state={run.outcomeState} data-done={done ? "" : undefined}>
          <span className="label">Outcome</span>
          <p>{done ? run.outcome : "Step through the stages to see the outcome."}</p>
        </div>

        <div className="trace-controls">
          <button type="button" className="btn" onClick={() => { setPlaying(false); setStep((v) => Math.max(0, v - 1)); }} disabled={step === 0}>
            Previous
          </button>
          <button type="button" className="btn" onClick={() => { setPlaying(false); setStep((v) => Math.min(last, v + 1)); }} disabled={done}>
            Next stage
          </button>
          <button type="button" className="btn btn-strong" onClick={play}>
            {reduce ? "Show full trace" : playing ? "Pause" : done ? "Replay" : "Play"}
          </button>
          <button type="button" className="btn" onClick={() => { setPlaying(false); setStep(0); }} disabled={step === 0}>
            Reset
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {`Stage ${step + 1} of ${last + 1}, ${current.label}: ${current.line}${done ? `. Outcome: ${run.outcome}` : ""}`}
        </p>
      </div>
    </div>
  );
}
