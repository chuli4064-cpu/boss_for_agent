import { FileSpreadsheet, FileText, Presentation, type LucideIcon } from "#lucide";
import type { KnowledgeFileType } from "../../data/mockKnowledge";
import { cn } from "./cn";

type FileTypeIconSize = "sm" | "md" | "lg";

interface FileTypeIconProps {
  type: KnowledgeFileType;
  size?: FileTypeIconSize;
  className?: string;
}

const fileTypeConfig: Record<
  KnowledgeFileType,
  {
    icon: LucideIcon;
    label: string;
    className: string;
  }
> = {
  PDF: {
    icon: FileText,
    label: "PDF",
    className: "bg-red-50 text-red-600 ring-red-100",
  },
  Word: {
    icon: FileText,
    label: "W",
    className: "bg-blue-50 text-blue-600 ring-blue-100",
  },
  Excel: {
    icon: FileSpreadsheet,
    label: "X",
    className: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  },
  PPT: {
    icon: Presentation,
    label: "PPT",
    className: "bg-orange-50 text-orange-600 ring-orange-100",
  },
};

const sizeClasses: Record<FileTypeIconSize, string> = {
  sm: "h-6 w-6 rounded-md",
  md: "h-8 w-8 rounded-lg",
  lg: "h-12 w-10 rounded-lg",
};

const iconSizeClasses: Record<FileTypeIconSize, string> = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export function FileTypeIcon({ type, size = "md", className }: FileTypeIconProps) {
  const config = fileTypeConfig[type];
  const Icon = config.icon;

  return (
    <span className={cn("inline-flex shrink-0 flex-col items-center justify-center ring-1 ring-inset", sizeClasses[size], config.className, className)}>
      <Icon className={iconSizeClasses[size]} />
      {size === "lg" ? <span className="mt-0.5 text-[9px] font-bold leading-none">{config.label}</span> : null}
    </span>
  );
}
