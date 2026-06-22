import { ChevronLeft, ChevronRight, Filter, Search } from "#lucide";
import { recentTraceRuns } from "../../data/mockTrace";
import type { TraceRun } from "../../data/mockTrace";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { cn } from "../ui/cn";
import { StatusBadge, statusDotClass } from "./StatusBadge";

const tabs = ["All 全部", "Running 运行中", "Completed 已完成", "Failed 失败"];

export function RecentRunsPanel() {
  return (
    <Card className="h-[610px] overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="border-b border-adc-border p-4">
        <h2 className="text-base font-bold text-adc-text">
          Recent Runs <span className="font-normal text-adc-muted">近期运行</span>
        </h2>
        <div className="mt-3 flex gap-2">
          <Input placeholder="Search runs..." leadingIcon={<Search className="h-4 w-4" />} className="rounded-lg" />
          <button type="button" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-adc-border text-adc-muted hover:border-adc-primary hover:text-adc-primary">
            <Filter className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 grid grid-cols-4 rounded-lg border border-adc-border bg-slate-50 p-1 text-[11px]">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              type="button"
              className={cn(
                "rounded-md px-1.5 py-1.5 font-medium transition",
                index === 0 ? "bg-white text-adc-primary shadow-sm" : "text-adc-muted hover:text-adc-text",
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="adc-scrollbar h-[426px] space-y-2 overflow-y-auto p-3">
        {recentTraceRuns.map((run, index) => (
          <RunItem key={run.id} run={run} selected={index === 0} />
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-adc-border px-4 py-3 text-sm text-adc-muted">
        <span>1-8 of 128</span>
        <div className="flex items-center gap-2">
          <button type="button" className="rounded p-1 hover:bg-slate-50">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {[1, 2, 3].map((page) => (
            <button
              key={page}
              type="button"
              className={cn(
                "h-6 min-w-6 rounded border px-1.5 text-xs",
                page === 1 ? "border-blue-300 bg-blue-50 text-adc-primary" : "border-transparent text-slate-600 hover:border-adc-border",
              )}
            >
              {page}
            </button>
          ))}
          <span>...</span>
          <button type="button" className="h-6 min-w-6 rounded px-1.5 text-xs text-slate-600 hover:border hover:border-adc-border">
            16
          </button>
          <button type="button" className="rounded p-1 hover:bg-slate-50">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Card>
  );
}

function RunItem({ run, selected }: { run: TraceRun; selected: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40",
        selected ? "border-blue-500 bg-blue-50/60" : "border-adc-border bg-white",
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", statusDotClass(run.status))} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="font-bold text-adc-text">{run.id}</span>
          <StatusBadge status={run.status} />
        </span>
        <span className="mt-1 block truncate text-sm text-adc-muted">{run.title}</span>
      </span>
      <span className="shrink-0 text-xs text-adc-muted">{run.time}</span>
    </button>
  );
}
