import type { PermissionItemStatus, PermissionRoleStatus } from "../../types";
import { cn } from "../ui/cn";

interface StatusBadgeProps {
  status: PermissionRoleStatus | PermissionItemStatus | "在线" | "离线";
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const enabled = status === "enabled" || status === "在线";
  const label = status === "enabled" ? "启用" : status === "disabled" ? "禁用" : status;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
        enabled ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-red-50 text-red-600 ring-red-100",
      )}
    >
      {label}
    </span>
  );
}
