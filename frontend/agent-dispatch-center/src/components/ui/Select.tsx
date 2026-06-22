import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "#lucide";
import { cn } from "./cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: string[];
}

export function Select({ options, className, ...props }: SelectProps) {
  return (
    <label className="relative block">
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-xl border border-adc-border bg-white px-3 pr-9 text-sm font-medium text-adc-text shadow-sm transition hover:border-blue-200 focus:border-adc-primary",
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </label>
  );
}
