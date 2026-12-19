import { Fragment, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { DEFAULT_NODE, EDGES, NODES, VIEWBOX, pathThrough } from "../../lib/content/architecture";
import StatusChip from "../StatusChip";

const GROUPS: Record<string, string> = {
  cli: "Entry · authenticated",
  partA: "Partitions · separate Linux users",
  w10: "Local only",
  guard: "Cloud-eligible · after the guard",
  rsi: "Offline · planned",
};

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

export default function ArchitectureExplorer() {
  const [selected, setSelected] = useState(DEFAULT_NODE);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const path = useMemo(() => pathThrough(selected), [selected]);
  const node = NODES.find((n) => n.id === selected) ?? NODES[0];
  const pathLabels = NODES.filter((n) => path.nodes.has(n.id)).map((n) => n.label);
  const list = (s: Set<string>) => NODES.filter((n) => s.has(n.id)).map((n) => n.label).join(", ") || "None";

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = NODES.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? Math.min(last, i + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? Math.max(0, i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  const rows: Array<[string, string | undefined]> = [
    ["Runs as", node.runsAs],
    ["Permissions", node.permissions],
    ["Enforces", node.enforces],
    ["Blocks", node.blocks],
    ["On failure", node.failure],
  ];

  return (
    <div className="arch">
      <div className="arch-stage" role="group" aria-label="Mac architecture. Select a component to see its data path and permissions.">
        <svg className="arch-edges" viewBox={`0 0 ${VIEWBOX.w} ${VIEWBOX.h}`} aria-hidden="true" focusable="false">
          <defs>
            <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
              <path d="M0 0 L8 4 L0 8 z" className="ah" />
            </marker>
            <marker id="ah-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="10" markerHeight="10" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
              <path d="M0 0 L8 4 L0 8 z" className="ah-on" />
            </marker>
          </defs>
          {EDGES.map((e, i) => (
            <g key={`${e.from}-${e.to}`} data-kind={e.kind}>
              <path d={e.d} className="edge" markerEnd="url(#ah)" />
              <path d={e.d} className="edge-on" data-on={path.edges.has(i) ? "" : undefined} markerEnd="url(#ah-on)" />
            </g>
          ))}
        </svg>
        {NODES.map((n, i) => {
          const style = {
            "--x": pct(n.box.x, VIEWBOX.w),
            "--y": pct(n.box.y, VIEWBOX.h),
            "--w": pct(n.box.w, VIEWBOX.w),
            "--h": pct(n.box.h, VIEWBOX.h),
            gridArea: n.area,
          } as CSSProperties;
          return (
            <Fragment key={n.id}>
              {GROUPS[n.id] ? (
                <p className="arch-group" style={{ gridArea: `g-${n.area}` }}>
                  {GROUPS[n.id]}
                </p>
              ) : null}
              <button
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                className="arch-node"
                data-status={n.status}
                data-on-path={path.nodes.has(n.id) ? "" : undefined}
                aria-pressed={selected === n.id}
                aria-controls="arch-inspector"
                style={style}
                onClick={() => setSelected(n.id)}
                onFocus={() => setSelected(n.id)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="arch-node-label">{n.label}</span>
                <span className="arch-node-sub">{n.sub}</span>
                <span className="arch-node-mark" aria-hidden="true" />
                <span className="sr-only">, status {n.status === "live" ? "live" : n.status === "slice4" ? "Slice 4, verified locally" : "planned"}</span>
              </button>
            </Fragment>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {`${node.label} selected. ${pathLabels.length} components on its data path.`}
      </p>
      <div id="arch-inspector" className="arch-inspector" role="region" aria-labelledby="arch-inspector-title">
        <p className="label">Inspector</p>
        <h3 id="arch-inspector-title" className="arch-inspector-title">
          {node.label}
        </h3>
        <p className="mono-sub">{node.sub}</p>
        <StatusChip status={node.status} long />
        <p className="arch-role">{node.role}</p>
        <dl className="spec-rows">
          {rows.map(([k, v]) => (
            <div key={k} className="spec-row" data-key={k === "Blocks" ? "blocks" : undefined}>
              <dt>{k}</dt>
              <dd data-empty={v ? undefined : ""}>{v ?? "Not published"}</dd>
            </div>
          ))}
        </dl>
        <dl className="arch-path">
          <div>
            <dt className="label">Upstream</dt>
            <dd className="mono">{list(path.up)}</dd>
          </div>
          <div>
            <dt className="label">Downstream</dt>
            <dd className="mono">{list(path.down)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
