import type { KnowledgeDocumentStatus } from "../../data/mockKnowledge";
import { cn } from "../ui/cn";

interface StatusBadgeProps {
  status: KnowledgeDocumentStatus;
  className?: string;
}

const statusClasses: Record<KnowledgeDocumentStatus, string> = {
  已索引: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  未索引: "bg-slate-100 text-slate-600 ring-slate-200",
  处理中: "bg-blue-50 text-blue-700 ring-blue-100",
  失败: "bg-red-50 text-red-700 ring-red-100",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", statusClasses[status], className)}>
      {status}
    </span>
  );
}
