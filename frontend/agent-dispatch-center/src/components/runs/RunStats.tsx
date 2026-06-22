import { CheckCircle, Clock, PlayCircle, RefreshCw, XCircle } from "#lucide";
import type { LucideIcon } from "#lucide";
import type { RunStatItem, RunStatTone } from "../../data/mockRuns";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";

interface RunStatsProps {
  stats: RunStatItem[];
}

const iconMap: Record<RunStatItem["icon"], LucideIcon> = {
  PlayCircle,
  CheckCircle,
  RefreshCw,
  XCircle,
  Clock,
};

const toneClasses: Record<RunStatTone, { icon: string; text: string }> = {
  blue: { icon: "bg-blue-50 text-adc-primary", text: "text-adc-primary" },
  green: { icon: "bg-emerald-50 text-emerald-600", text: "text-emerald-600" },
  red: { icon: "bg-red-50 text-red-500", text: "text-red-500" },
  purple: { icon: "bg-violet-50 text-violet-600", text: "text-violet-600" },
};

export function RunStats({ stats }: RunStatsProps) {
  return (
    <div className="grid gap-3 xl:grid-cols-5">
      {stats.map((stat) => {
        const Icon = iconMap[stat.icon];
        const tone = toneClasses[stat.tone];
        return (
          <Card key={stat.title} className="rounded-[14px] p-4">
            <div className="flex items-center gap-4">
              <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", tone.icon)}>
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-adc-muted">{stat.title}</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-adc-text">{stat.value}</p>
                <p
                  className={cn(
                    "mt-1 text-xs font-medium",
                    stat.trendTone === "up" ? "text-adc-primary" : stat.trendTone === "down" ? tone.text : "text-slate-500",
                  )}
                >
                  {stat.description}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
