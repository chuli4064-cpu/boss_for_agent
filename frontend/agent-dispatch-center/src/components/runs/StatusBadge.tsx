import { CheckCircle2, Clock3, Loader2, XCircle } from "#lucide";
import { cn } from "../ui/cn";
import type { RunStatus } from "../../data/mockRuns";

interface StatusBadgeProps {
  status: RunStatus;
  withIcon?: boolean;
  className?: string;
}

const statusClasses: Record<RunStatus, string> = {
  已完成: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  运行中: "bg-blue-50 text-blue-700 ring-blue-100",
  排队中: "bg-amber-50 text-amber-700 ring-amber-100",
  失败: "bg-red-50 text-red-700 ring-red-100",
  已取消: "bg-slate-100 text-slate-600 ring-slate-200",
};

const statusIcons: Record<RunStatus, typeof CheckCircle2> = {
  已完成: CheckCircle2,
  运行中: Loader2,
  排队中: Clock3,
  失败: XCircle,
  已取消: Clock3,
};

export function StatusBadge({ status, withIcon = false, className }: StatusBadgeProps) {
  const Icon = statusIcons[status];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
        statusClasses[status],
        className,
      )}
    >
      {withIcon ? <Icon className={cn("h-3.5 w-3.5", status === "运行中" ? "animate-spin" : "")} /> : null}
      {status}
    </span>
  );
}
