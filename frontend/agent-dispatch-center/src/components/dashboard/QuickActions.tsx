import type { DashboardQuickAction } from "../../data/dashboardModel";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";

const toneClasses: Record<DashboardQuickAction["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary",
  purple: "bg-violet-50 text-violet-600",
  green: "bg-emerald-50 text-emerald-600",
  orange: "bg-orange-50 text-orange-500",
  slate: "bg-slate-100 text-slate-600",
};

interface QuickActionsProps {
  actions: DashboardQuickAction[];
  onAction: (action: DashboardQuickAction) => void;
}

export function QuickActions({ actions, onAction }: QuickActionsProps) {
  return (
    <Card className="min-h-[252px]" title="快捷操作">
      <div className="grid grid-cols-2 gap-3 px-5 py-4">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => onAction(action)}
              className="flex min-h-[76px] flex-col items-center justify-center rounded-2xl border border-transparent bg-[#F8FAFD] px-3 py-3 text-sm font-medium text-adc-text transition hover:border-blue-100 hover:bg-white hover:shadow-soft"
            >
              <span className={cn("mb-2 flex h-9 w-9 items-center justify-center rounded-xl", toneClasses[action.tone])}>
                <Icon className="h-4 w-4" />
              </span>
              {action.label}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
