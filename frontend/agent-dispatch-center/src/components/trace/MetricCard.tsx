import type { TraceMetric } from "../../data/mockTrace";
import { cn } from "../ui/cn";

const toneClasses: Record<TraceMetric["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
};

export function MetricCard({ metric }: { metric: TraceMetric }) {
  const Icon = metric.icon;

  return (
    <div className="min-h-[136px] rounded-xl border border-adc-border bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-panel">
      <div className="flex items-start gap-3">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1", toneClasses[metric.tone])}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 text-xs leading-4 text-adc-muted">
          <div className="truncate">{metric.title}</div>
          <div className="truncate">{metric.subtitle}</div>
        </div>
      </div>
      <div className="mt-2 break-words text-[22px] font-bold leading-7 tracking-tight text-adc-text">{metric.value}</div>
      <div className="mt-1 text-xs leading-4 text-adc-muted">
        {metric.trend ? (
          <span className={metric.trendTone === "down" ? "font-semibold text-emerald-600" : "font-semibold text-emerald-600"}>
            {metric.trend}{" "}
          </span>
        ) : null}
        {metric.description}
      </div>
    </div>
  );
}
