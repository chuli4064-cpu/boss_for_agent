import type { Status } from "../../types";
import { cn } from "../ui/cn";

const badgeClasses: Partial<Record<Status, string>> = {
  Running: "bg-blue-50 text-blue-700 ring-blue-100",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-100",
  Pending: "bg-slate-100 text-slate-600 ring-slate-200",
  Error: "bg-red-50 text-red-700 ring-red-100",
};

const dotClasses: Partial<Record<Status, string>> = {
  Running: "bg-adc-primary",
  Completed: "bg-emerald-500",
  Waiting: "bg-amber-500",
  Pending: "bg-slate-400",
  Error: "bg-red-500",
};

export function statusDotClass(status: Status) {
  return dotClasses[status] ?? "bg-slate-400";
}

export function StatusBadge({ status, label, withDot = false }: { status: Status; label?: string; withDot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
        badgeClasses[status] ?? "bg-slate-100 text-slate-600 ring-slate-200",
      )}
    >
      {withDot ? <span className={cn("h-1.5 w-1.5 rounded-full", statusDotClass(status))} /> : null}
      {label ?? status}
    </span>
  );
}
