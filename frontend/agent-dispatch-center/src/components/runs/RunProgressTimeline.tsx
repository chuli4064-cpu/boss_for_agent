import { Check, Clock3, Loader2, X } from "#lucide";
import type { RunTimelineStep } from "../../data/mockRuns";
import { cn } from "../ui/cn";

interface RunProgressTimelineProps {
  steps: RunTimelineStep[];
}

const markerClasses: Record<RunTimelineStep["status"], string> = {
  完成: "bg-emerald-500 text-white",
  运行中: "bg-adc-primary text-white",
  等待中: "bg-slate-200 text-slate-500",
  失败: "bg-red-500 text-white",
};

export function RunProgressTimeline({ steps }: RunProgressTimelineProps) {
  return (
    <div className="space-y-0">
      {steps.map((step, index) => (
        <div key={step.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < steps.length - 1 ? <div className="absolute left-[11px] top-6 h-[calc(100%-24px)] w-px bg-emerald-100" /> : null}
          <div className={cn("relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full", markerClasses[step.status])}>
            {step.status === "完成" ? <Check className="h-3.5 w-3.5" /> : null}
            {step.status === "运行中" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {step.status === "等待中" ? <Clock3 className="h-3.5 w-3.5" /> : null}
            {step.status === "失败" ? <X className="h-3.5 w-3.5" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-adc-text">{step.agent}</p>
                <p className="mt-1 text-xs text-adc-muted">{step.description}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-medium text-slate-500">{step.time}</p>
                <p className="mt-1 text-xs text-slate-400">{step.duration}</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
