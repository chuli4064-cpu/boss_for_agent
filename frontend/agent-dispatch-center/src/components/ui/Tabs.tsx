import { cn } from "./cn";

interface TabsProps {
  tabs: string[];
  active: string;
  className?: string;
  onChange?: (tab: string) => void;
}

export function Tabs({ tabs, active, className, onChange }: TabsProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange?.(tab)}
          className={cn(
            "h-10 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition",
            tab === active
              ? "border-adc-primary text-adc-primary"
              : "border-transparent text-adc-muted hover:text-adc-text",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
