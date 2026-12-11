import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { AgentEvent } from "../../shared/types";
import { AGENT_META } from "../agents";
import { ago, cx } from "../util";

type FilterKind = "all" | "decisions" | "remediations";

const detailClampStyle: CSSProperties = {
  display: "-webkit-box",
  WebkitLineClamp: 2,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
};

export default function ActivityStream({ events }: { events: AgentEvent[] }) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<FilterKind>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const nonSnapshot = events.filter((event) => event.type !== "snapshot");
  const shownEvents = nonSnapshot.filter((e) => {
    if (filter === "decisions")
      return e.type === "decision" || e.type === "plan.created" || e.type === "plan.updated";
    if (filter === "remediations") return e.type === "remediation" || e.type === "plan.updated";
    return true;
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [shownEvents.length]);

  return (
    <div className="panel panel-pad">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="label">Agent activity</span>
          <span className="chip bg-slate-100 text-[10px] text-slate-500">{shownEvents.length}</span>
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px]">
          {(["all", "decisions", "remediations"] as FilterKind[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cx(
                "rounded-md px-2 py-0.5 font-medium capitalize transition",
                filter === f ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="scroll-thin max-h-[60vh] space-y-2 overflow-y-auto pr-1">
        {shownEvents.map((event) => {
          const meta = AGENT_META[event.agent];
          const highlighted = event.type === "remediation" || event.type === "run.complete";
          const expanded = expandedId === event.id;

          return (
            <button
              type="button"
              key={event.id}
              onClick={() => setExpandedId(expanded ? null : event.id)}
              className={cx(
                "animate-slide-in flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                highlighted ? "border-slate-300" : "border-slate-100 hover:border-slate-200",
              )}
              style={{ background: highlighted ? `${meta.hex}0d` : "white" }}
            >
              <div
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-[11px] font-bold"
                style={{ color: meta.hex, background: `${meta.hex}14`, border: `1px solid ${meta.hex}33` }}
              >
                {meta.glyph}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="text-xs font-semibold" style={{ color: meta.hex }}>
                    {meta.name}
                  </span>
                  <span className="min-w-0 text-sm font-medium leading-snug text-slate-800">
                    {event.title}
                  </span>
                </div>
                {event.detail && (
                  <div
                    className="mt-1 text-xs leading-relaxed text-slate-500"
                    style={expanded ? undefined : detailClampStyle}
                  >
                    {event.detail}
                  </div>
                )}
              </div>

              <div className="shrink-0 pt-0.5 text-[11px] font-medium text-slate-300">{ago(event.ts)}</div>
            </button>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
