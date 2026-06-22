import { AlertTriangle, Shield, UserPlus, Users } from "#lucide";
import type { LucideIcon } from "#lucide";
import type { PermissionStatDto } from "../../types";
import { cn } from "../ui/cn";

const toneClasses: Record<PermissionStatDto["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  orange: "bg-orange-50 text-orange-500 ring-orange-100",
};

const iconMap: Record<string, LucideIcon> = {
  Users,
  UserPlus,
  Shield,
  AlertTriangle,
};

export function StatsCards({ stats }: { stats: PermissionStatDto[] }) {
  return (
    <section className="grid gap-4 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = iconMap[stat.icon] ?? Shield;
        return (
          <div key={stat.title} className="rounded-2xl border border-adc-border bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-panel">
            <div className="flex items-center gap-4">
              <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1", toneClasses[stat.tone])}>
                <Icon className="h-7 w-7" />
              </span>
              <div className="min-w-0">
                <div className="text-sm text-adc-muted">{stat.title}</div>
                <div className="mt-1 text-3xl font-bold tracking-tight text-adc-text">{stat.value}</div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span className="text-adc-muted">{stat.description}</span>
                  <span className={cn("font-semibold", stat.change_tone === "green" ? "text-emerald-600" : "text-red-500")}>{stat.change}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
