import { ChevronRight } from "#lucide";
import type { LucideIcon } from "#lucide";
import { cn } from "../ui/cn";

interface SidebarItemProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
}

export function SidebarItem({ title, subtitle, icon: Icon, active, onClick }: SidebarItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left transition",
        active
          ? "bg-gradient-to-r from-adc-primary to-adc-primary2 text-white shadow-sm"
          : "text-slate-700 hover:bg-[#EAF3FF] hover:text-adc-primary",
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          active ? "bg-white/15 text-white" : "bg-slate-50 text-slate-600 group-hover:bg-white group-hover:text-adc-primary",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className={cn("block truncate text-xs", active ? "text-blue-100" : "text-adc-muted")}>{subtitle}</span>
      </span>
      <ChevronRight className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-slate-400")} />
    </button>
  );
}
