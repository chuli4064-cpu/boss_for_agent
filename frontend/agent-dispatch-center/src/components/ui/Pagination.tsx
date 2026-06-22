import { ChevronLeft, ChevronRight } from "#lucide";
import { Select } from "./Select";
import { cn } from "./cn";

interface PaginationProps {
  totalLabel: string;
  currentPage: number;
  pages: Array<number | "...">;
}

export function Pagination({ totalLabel, currentPage, pages }: PaginationProps) {
  return (
    <div className="flex min-h-[58px] items-center justify-between border-t border-adc-border px-4 py-3">
      <div className="text-sm text-adc-muted">{totalLabel}</div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-adc-soft hover:text-adc-primary"
          aria-label="上一页"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((page, index) =>
          page === "..." ? (
            <span key={`ellipsis-${index}`} className="px-2 text-sm text-adc-muted">
              ...
            </span>
          ) : (
            <button
              key={page}
              type="button"
              className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-sm font-medium transition",
                page === currentPage
                  ? "border-adc-primary bg-white text-adc-primary shadow-sm"
                  : "border-transparent text-adc-text hover:border-blue-200 hover:bg-adc-soft hover:text-adc-primary",
              )}
            >
              {page}
            </button>
          ),
        )}
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-adc-soft hover:text-adc-primary"
          aria-label="下一页"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <Select options={["10 条/页", "20 条/页", "50 条/页"]} className="h-9 w-[96px] rounded-lg text-xs" />
      </div>
    </div>
  );
}
