import type { InputHTMLAttributes } from "react";
import { cn } from "./cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: React.ReactNode;
}

export function Input({ leadingIcon, className, ...props }: InputProps) {
  return (
    <label className="relative block">
      {leadingIcon ? <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-adc-muted">{leadingIcon}</span> : null}
      <input
        className={cn(
          "h-10 w-full rounded-xl border border-adc-border bg-white px-3 text-sm text-adc-text transition placeholder:text-adc-muted hover:border-blue-200 focus:border-adc-primary",
          leadingIcon ? "pl-9" : "",
          className,
        )}
        {...props}
      />
    </label>
  );
}
