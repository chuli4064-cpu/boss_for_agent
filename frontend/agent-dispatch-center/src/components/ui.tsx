import type React from "react";
import type { Metric, Status } from "../types";

const statusStyles: Record<Status, string> = {
  Online: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Running: "bg-blue-50 text-blue-700 ring-blue-200",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Waiting: "bg-amber-50 text-amber-700 ring-amber-200",
  Review: "bg-orange-50 text-orange-700 ring-orange-200",
  Offline: "bg-slate-100 text-slate-600 ring-slate-200",
  Error: "bg-red-50 text-red-700 ring-red-200",
  Pending: "bg-slate-50 text-slate-600 ring-slate-200",
  Live: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function statusDotClass(status: Status) {
  if (status === "Online" || status === "Completed" || status === "Live" || status === "Published") {
    return "bg-emerald-500";
  }
  if (status === "Running") return "bg-blue-500";
  if (status === "Waiting" || status === "Review") return "bg-amber-500";
  if (status === "Error") return "bg-red-500";
  return "bg-slate-400";
}

export function StatusBadge({ status, label }: { status: Status; label?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(status)}`} />
      {label ?? status}
    </span>
  );
}

export function IconButton({
  children,
  label,
  active,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-sm transition hover:border-blue-300 hover:text-blue-600 ${
        active ? "border-blue-200 bg-blue-50 text-blue-600" : "border-adc-border bg-white text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  icon,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-adc-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-adc-primary2"
    >
      {icon}
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  icon,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-adc-border bg-white px-4 text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
    >
      {icon}
      {children}
    </button>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-adc-border bg-white shadow-soft ${className}`}>
      {children}
    </section>
  );
}

export function MetricCard({ metric }: { metric: Metric }) {
  const Icon = metric.icon;
  return (
    <Panel className="flex min-h-[86px] items-center gap-4 p-4">
      {Icon ? (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <div className="min-w-0">
        <div className="text-xs font-medium text-adc-muted">{metric.label}</div>
        <div className="mt-1 text-2xl font-semibold tracking-tight text-adc-text">{metric.value}</div>
        {metric.caption ? (
          <div className="mt-1 text-xs text-adc-muted">
            {metric.caption}
            {metric.delta ? <span className="ml-2 font-medium text-emerald-600">{metric.delta}</span> : null}
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
