import { cn } from "./cn";

type ProgressTone = "blue" | "green" | "orange" | "purple" | "slate";

interface ProgressProps {
  value: number;
  tone?: ProgressTone;
  className?: string;
}

const barClasses: Record<ProgressTone, string> = {
  blue: "bg-adc-primary",
  green: "bg-emerald-500",
  orange: "bg-amber-400",
  purple: "bg-violet-500",
  slate: "bg-slate-300",
};

export function Progress({ value, tone = "blue", className }: ProgressProps) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-slate-100", className)}>
      <div className={cn("h-full rounded-full transition-all", barClasses[tone])} style={{ width: `${safeValue}%` }} />
    </div>
  );
}
