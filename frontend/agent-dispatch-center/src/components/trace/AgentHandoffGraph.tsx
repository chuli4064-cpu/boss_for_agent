import { Maximize2 } from "#lucide";
import { handoffLegend, handoffNodes } from "../../data/mockTrace";
import type { HandoffNode } from "../../data/mockTrace";
import type { Status } from "../../types";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";
import { statusDotClass } from "./StatusBadge";

const nodeClasses: Partial<Record<Status, string>> = {
  Completed: "border-emerald-500 bg-emerald-50 text-emerald-800",
  Running: "border-adc-primary bg-blue-50 text-blue-800",
  Waiting: "border-amber-500 border-dashed bg-amber-50 text-amber-800",
  Pending: "border-slate-400 border-dashed bg-slate-50 text-slate-600",
  Error: "border-red-500 bg-red-50 text-red-700",
};

export function AgentHandoffGraph() {
  return (
    <Card
      className="overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft"
      title={
        <span>
          Agent Handoff Graph <span className="font-normal text-adc-muted">智能体交接图</span>
        </span>
      }
      action={
        <div className="flex items-center gap-2">
          <span className="text-xs text-adc-muted">Layout:</span>
          <select className="h-8 rounded-lg border border-adc-border bg-white px-3 text-xs text-slate-700">
            <option>Left to Right</option>
          </select>
          <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg border border-adc-border text-adc-muted hover:border-adc-primary hover:text-adc-primary">
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="p-4">
        <div className="adc-scrollbar overflow-x-auto rounded-xl border border-adc-border bg-white p-5">
          <div className="flex min-w-[760px] items-center gap-3">
            {handoffNodes.map((node, index) => (
              <div key={node.label} className="flex items-center gap-3">
                <GraphNode node={node} />
                {index < handoffNodes.length - 1 ? <ArrowConnector /> : null}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 rounded-xl border border-adc-border bg-white px-4 py-3 text-xs text-adc-muted">
          {handoffLegend.map((item) => (
            <span key={item.label} className="flex items-center gap-2">
              <span className={cn("h-2 w-2 rounded-full", statusDotClass(item.status))} />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

function GraphNode({ node }: { node: HandoffNode }) {
  return (
    <div className="relative">
      <div
        className={cn(
          "flex h-16 w-20 items-center justify-center whitespace-pre-line rounded-xl border text-center text-sm font-bold",
          nodeClasses[node.status] ?? "border-slate-300 bg-slate-50 text-slate-600",
        )}
      >
        {node.label}
      </div>
      <span className={cn("absolute -bottom-6 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full ring-4 ring-white", statusDotClass(node.status))} />
      {node.active ? <span className="absolute -bottom-7 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-white bg-adc-primary shadow-sm" /> : null}
    </div>
  );
}

function ArrowConnector() {
  return (
    <div className="flex items-center text-slate-500">
      <div className="h-px w-7 bg-slate-400" />
      <span className="-ml-1 text-lg leading-none">›</span>
    </div>
  );
}
