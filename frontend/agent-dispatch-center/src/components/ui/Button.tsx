import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-adc-primary text-white shadow-sm hover:bg-adc-primary2",
  secondary: "border border-adc-border bg-white text-adc-text hover:border-adc-primary hover:text-adc-primary",
  ghost: "text-adc-muted hover:bg-adc-soft hover:text-adc-primary",
};

export function Button({ variant = "secondary", className, type = "button", children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
