import type { DashboardMetric } from "../../data/mockDashboard";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";
import { Sparkline } from "./Sparkline";

interface MetricCardProps {
  metric: DashboardMetric;
}

const iconToneClasses: Record<DashboardMetric["iconTone"], string> = {
  blue: "bg-blue-50 text-adc-primary",
  purple: "bg-violet-50 text-violet-600",
  green: "bg-emerald-50 text-emerald-600",
  orange: "bg-orange-50 text-orange-500",
};

const trendToneClasses: Record<DashboardMetric["trendTone"], string> = {
  up: "text-teal-600",
  good: "text-emerald-600",
  down: "text-red-500",
};

export function MetricCard({ metric }: MetricCardProps) {
  const Icon = metric.icon;

  return (
    <Card className="relative h-[138px] overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-adc-muted">{metric.title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-adc-text">{metric.value}</p>
        </div>
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-full", iconToneClasses[metric.iconTone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="absolute bottom-4 left-5 text-sm text-adc-muted">
        <span className={cn("font-semibold", trendToneClasses[metric.trendTone])}>{metric.trend}</span>
      </div>
      <div className="absolute bottom-4 right-5 h-12 w-28">
        <Sparkline values={metric.values} type={metric.chartType} tone={metric.chartTone} />
      </div>
    </Card>
  );
}
