import type { WorkflowCanvasNode, WorkflowNodeTone } from "../../data/mockWorkflow";
import { cn } from "../ui/cn";

const toneClasses: Record<WorkflowNodeTone, string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  teal: "bg-teal-50 text-teal-600 ring-teal-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  orange: "bg-orange-50 text-orange-500 ring-orange-100",
  slate: "bg-slate-50 text-slate-600 ring-slate-100",
};

const borderClasses: Record<WorkflowNodeTone, string> = {
  blue: "border-blue-200",
  green: "border-emerald-200",
  teal: "border-teal-200",
  purple: "border-violet-200",
  orange: "border-orange-300",
  slate: "border-slate-200",
};

export function WorkflowNode({ node }: { node: WorkflowCanvasNode }) {
  const Icon = node.icon;

  return (
    <button
      type="button"
      className={cn(
        "absolute flex h-[66px] w-[204px] items-center gap-2 rounded-xl border bg-white px-3 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-panel",
        node.selected ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-100" : borderClasses[node.tone],
        node.dashed ? "border-dashed" : "",
      )}
      style={{ left: node.x, top: node.y }}
    >
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1", toneClasses[node.tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-600">{node.order}</span>
          <span className="truncate text-sm font-bold text-adc-text">{node.name}</span>
          <span className={cn("ml-auto h-2 w-2 rounded-full", node.status === "Waiting" ? "bg-amber-500" : node.status === "Running" ? "bg-adc-primary" : "bg-emerald-500")} />
        </span>
        <span className="mt-1 block truncate text-xs text-adc-muted">{node.description}</span>
        <span className="mt-1 block truncate text-xs text-slate-500">{node.tokens}</span>
      </span>
    </button>
  );
}
