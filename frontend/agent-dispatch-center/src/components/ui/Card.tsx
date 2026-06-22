import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title?: ReactNode;
  action?: ReactNode;
}

export function Card({ title, action, children, className, ...props }: CardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-adc-border bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-panel",
        className,
      )}
      {...props}
    >
      {(title || action) && (
        <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
          <h2 className="text-base font-semibold text-adc-text">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
