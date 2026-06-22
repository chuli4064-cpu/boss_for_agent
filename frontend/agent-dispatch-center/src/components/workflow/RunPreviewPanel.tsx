import { ChevronRight } from "#lucide";
import type { WorkflowCanvasNode, WorkflowEdge } from "../../data/mockWorkflow";
import type { Status } from "../../types";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { Tabs } from "../ui/Tabs";
import { cn } from "../ui/cn";

const statusClasses: Record<Status, string> = {
  Online: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Running: "border-blue-300 bg-blue-50 text-adc-primary",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Waiting: "border-amber-200 bg-amber-50 text-amber-700",
  Review: "border-amber-200 bg-amber-50 text-amber-700",
  Offline: "border-slate-200 bg-slate-50 text-slate-600",
  Error: "border-red-200 bg-red-50 text-red-600",
  Pending: "border-slate-200 bg-slate-50 text-slate-600",
  Live: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Published: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export function RunPreviewPanel({
  workflowId,
  nodes,
  edges,
}: {
  workflowId: string;
  nodes: WorkflowCanvasNode[];
  edges: WorkflowEdge[];
}) {
  const previewSteps = nodes.slice(0, 8).map((node, index) => ({
    id: index + 1,
    name: node.name,
    time: node.status,
    tokens: node.tokens || "-",
    status: node.status,
  }));
  const running = nodes.filter((node) => node.status === "Running").length;
  const completed = nodes.filter((node) => node.status === "Completed").length;
  const validation = nodes.length ? Math.round((completed / nodes.length) * 100) : 0;

  return (
    <Card className="min-w-0 overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="grid lg:grid-cols-[190px_minmax(0,1fr)]">
        <div className="border-b border-adc-border p-4 lg:border-b-0 lg:border-r">
          <Tabs tabs={["Run Preview 运行预览", "Execution Summary 执行摘要"]} active="Run Preview 运行预览" className="mb-4 overflow-hidden" />
          <div className="space-y-3 text-sm">
            <PreviewRow label="工作流编号" value={workflowId || "-"} badge="API" />
            <PreviewRow label="节点数" value={String(nodes.length)} />
            <PreviewRow label="连线数" value={String(edges.length)} />
            <PreviewRow label="Status" value={running ? "运行中" : "可编辑"} highlight />
            <PreviewRow label="Mode" value="JSON 保存" />
          </div>
        </div>

        <div className="p-4">
          <div className="adc-scrollbar flex gap-3 overflow-x-auto pb-2">
            {previewSteps.map((step, index) => (
              <div
                key={step.id}
                className={cn(
                  "relative min-w-[126px] rounded-xl border bg-white p-3 text-xs",
                  step.status === "Running" ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-100" : "border-adc-border",
                )}
              >
                <div className="flex items-center gap-2 font-semibold text-adc-text">
                  <span>{step.id}</span>
                  <span className="truncate">{step.name}</span>
                </div>
                <div className="mt-2 text-adc-muted">{step.time}</div>
                <div className="mt-1 text-adc-muted">{step.tokens}</div>
                <span className={cn("absolute right-2 top-2 h-2 w-2 rounded-full", step.status === "Completed" ? "bg-emerald-500" : step.status === "Running" ? "bg-adc-primary" : "bg-amber-500")} />
                {index < previewSteps.length - 1 ? <ChevronRight className="absolute -right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" /> : null}
              </div>
            ))}
            {previewSteps.length === 0 ? <div className="rounded-xl border border-dashed border-adc-border p-4 text-sm text-adc-muted">暂无运行预览节点</div> : null}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-5">
            {[
              { label: "Nodes", value: String(nodes.length), caption: "后端节点", delta: "+0", tone: "blue" },
              { label: "Edges", value: String(edges.length), caption: "后端连线", delta: "+0", tone: "blue" },
              { label: "Running", value: String(running), caption: "运行节点", delta: "+0", tone: "green" },
              { label: "Completed", value: String(completed), caption: "完成节点", delta: "+0", tone: "green" },
              { label: "Validation", value: `${validation}%`, caption: "完成比例", delta: "+0", tone: "green" },
            ].map((metric) => (
              <div key={metric.label} className="rounded-xl border border-adc-border bg-white p-4">
                <div className="text-xs text-adc-muted">{metric.label}</div>
                <div className={cn("mt-2 text-2xl font-bold", metric.label === "Validation" ? "text-emerald-600" : "text-adc-text")}>{metric.value}</div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-adc-muted">{metric.caption}</span>
                  <span className="font-semibold text-emerald-600">{metric.delta}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function PreviewRow({ label, value, badge, highlight }: { label: string; value: string; badge?: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-adc-muted">{label}</span>
      <span className={cn("font-semibold", highlight ? "text-adc-primary" : "text-slate-700")}>{value}</span>
      {badge ? <Badge tone="green">{badge}</Badge> : null}
    </div>
  );
}
