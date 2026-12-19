import { STATUS_LABEL, STATUS_LONG, type Status } from "../lib/content/types";

/** Status is carried by line style and text, never by colour alone: live = solid, slice4 = outlined, planned = dashed. */
export default function StatusChip({ status, long = false }: { status: Status; long?: boolean }) {
  return (
    <span className="chip" data-status={status} title={STATUS_LONG[status]}>
      <span className="chip-mark" aria-hidden="true" />
      {long ? STATUS_LONG[status] : STATUS_LABEL[status]}
    </span>
  );
}

const STATE_LABEL = { pass: "Pass", block: "Block", local: "Local", skip: "Not reached", info: "Input" } as const;

export function StateChip({ state }: { state: keyof typeof STATE_LABEL }) {
  return (
    <span className="state" data-state={state}>
      {STATE_LABEL[state]}
    </span>
  );
}
