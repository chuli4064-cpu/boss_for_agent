import { CheckCircle2, ChevronDown, Copy, X } from "#lucide";
import { stepDetail, stepLogs, stepMetrics, stepToolCalls } from "../../data/mockTrace";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

const tabs = ["Input", "Output", "Prompt", "Tool Calls", "Logs", "Metadata"];

export function StepDetailPanel() {
  return (
    <Card className="h-[610px] overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-adc-text">{stepDetail.title}</h2>
            <span className="text-sm font-medium text-slate-600">{stepDetail.event}</span>
          </div>
          <div className="mt-3 flex gap-5 text-sm">
            <span className="inline-flex items-center gap-2 text-adc-muted">
              Status 运行状态 <StatusBadge status={stepDetail.status} />
            </span>
            <span className="inline-flex items-center gap-2 text-adc-muted">
              Duration 耗时 <span className="font-bold text-adc-text">{stepDetail.duration}</span>
            </span>
          </div>
        </div>
        <button type="button" className="rounded-lg p-1.5 text-adc-muted hover:bg-slate-50 hover:text-slate-900" aria-label="关闭">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-adc-border px-4">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              type="button"
              className={cn(
                "shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition",
                index === 0 ? "border-adc-primary text-adc-primary" : "border-transparent text-adc-muted hover:text-adc-text",
              )}
            >
              {tab}
              {tab === "Tool Calls" ? <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">2</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="adc-scrollbar h-[496px] overflow-y-auto p-5">
        <DetailBox title="User Task">{stepDetail.userTask}</DetailBox>
        <DetailBox title="Step Input" code>
          {stepDetail.inputJson}
        </DetailBox>

        <div className="mt-4 grid grid-cols-4 gap-3">
          {stepMetrics.map((metric) => (
            <div key={metric.label} className="rounded-lg border border-adc-border bg-white p-3">
              <div className="text-xs text-adc-muted">{metric.label}</div>
              <div className="mt-1 text-sm font-bold text-adc-text">{metric.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-sm font-bold text-adc-text">Tool Calls</h3>
          <div className="space-y-2">
            {stepToolCalls.map((call) => (
              <div key={call.name} className="flex items-center gap-3 rounded-lg border border-adc-border bg-white px-3 py-2 text-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500 text-xs">⊙</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-adc-text">{call.name}</span>
                  <span className="block truncate font-mono text-xs text-adc-muted">{call.args}</span>
                </span>
                <StatusBadge status={call.status} withDot />
                <span className="text-sm text-slate-600">{call.duration}</span>
                <ChevronDown className="h-4 w-4 text-adc-muted" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-adc-text">Logs（最近 5 条）</h3>
            <button type="button" className="text-xs font-semibold text-adc-primary hover:text-adc-primary2">
              View All
            </button>
          </div>
          <div className="rounded-lg border border-adc-border bg-slate-50 p-3 font-mono text-xs text-slate-600">
            {stepLogs.map((log) => (
              <div key={`${log.time}-${log.text}`} className="flex justify-between gap-4 py-1">
                <span>
                  {log.time} &nbsp; {log.text}
                </span>
                <span className="font-sans font-semibold text-adc-primary">{log.level}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function DetailBox({ title, children, code }: { title: string; children: React.ReactNode; code?: boolean }) {
  return (
    <div className="mt-4 first:mt-0">
      <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
        {title}
        <Copy className="h-4 w-4 text-adc-muted" />
      </div>
      <div
        className={cn(
          "rounded-lg border border-adc-border bg-white p-3 text-sm leading-6 text-slate-700",
          code ? "whitespace-pre-wrap font-mono text-blue-900" : "",
        )}
      >
        {children}
      </div>
    </div>
  );
}
