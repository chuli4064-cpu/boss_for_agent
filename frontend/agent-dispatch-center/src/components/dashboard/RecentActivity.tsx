import { ChevronRight } from "#lucide";
import type { ActivityItem } from "../../data/mockDashboard";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";

const toneClasses: Record<ActivityItem["tone"], string> = {
  green: "bg-emerald-50 text-emerald-600",
  cyan: "bg-cyan-50 text-cyan-600",
  orange: "bg-orange-50 text-orange-500",
  amber: "bg-amber-50 text-amber-600",
  red: "bg-red-50 text-red-500",
  blue: "bg-blue-50 text-adc-primary",
};

interface RecentActivityProps {
  activities: ActivityItem[];
}

export function RecentActivity({ activities }: RecentActivityProps) {
  return (
    <Card
      className="h-full min-h-[326px]"
      title="最近活动"
      action={
        <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-adc-primary hover:text-adc-primary2">
          查看全部 <ChevronRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="space-y-4 px-5 py-4">
        {activities.length === 0 ? (
          <div className="py-10 text-center text-sm text-adc-muted">暂无审计活动</div>
        ) : null}
        {activities.map((activity) => {
          const Icon = activity.icon;
          return (
            <div key={`${activity.title}-${activity.time}`} className="flex items-start gap-3">
              <div className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", toneClasses[activity.tone])}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="truncate text-sm font-semibold text-adc-text">{activity.title}</p>
                  <span className="shrink-0 text-xs text-slate-500">{activity.time}</span>
                </div>
                <p className="mt-1 truncate text-sm text-adc-muted">{activity.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
