import { ChevronDown } from "#lucide";
import type { TraceTimelineStep } from "../../data/mockTrace";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

export function TimelineStep({ step }: { step: TraceTimelineStep }) {
  const Icon = step.icon;

  return (
    <button
      type="button"
      className={cn(
        "relative grid w-full grid-cols-[78px_42px_42px_minmax(0,1fr)_92px_64px_20px] items-center gap-3 rounded-xl border bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/30",
        step.selected ? "border-blue-500 bg-blue-50/50 ring-2 ring-blue-100" : "border-transparent",
      )}
    >
      <span className="text-sm text-slate-600">
        <span className="block">{step.time}</span>
        <span className="block text-xs text-adc-muted">{step.offset}</span>
      </span>
      <span
        className={cn(
          "z-10 flex h-10 w-10 items-center justify-center rounded-full border bg-white text-lg font-bold",
          step.selected ? "border-blue-500 text-adc-primary ring-4 ring-blue-50" : "border-adc-border text-slate-700",
        )}
      >
        {step.id}
      </span>
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-adc-border bg-slate-50 text-adc-primary">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-adc-text">{step.title}</span>
        <span className="mt-1 block truncate text-sm text-adc-muted">{step.description}</span>
      </span>
      <StatusBadge status={step.status} />
      <span className="text-right text-sm font-medium text-slate-600">{step.duration}</span>
      <ChevronDown className={cn("h-4 w-4 text-adc-muted", step.selected ? "rotate-180" : "")} />
    </button>
  );
}
