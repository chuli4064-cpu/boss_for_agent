import { ChevronDown, Download, Plus } from "#lucide";
import { Button } from "../ui/Button";

export function RunsHeader() {
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
      <div>
        <div className="flex items-end gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-adc-text">Runs</h1>
          <span className="pb-1 text-base font-semibold text-slate-600">运行中心</span>
        </div>
        <p className="mt-2 text-sm text-adc-muted">管理与查看所有运行任务，支持筛选、追踪与结果分析。</p>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" className="min-w-[142px]">
          <Download className="h-4 w-4" />
          导出运行报告
        </Button>
        <Button variant="primary" className="min-w-[132px]">
          <Plus className="h-4 w-4" />
          创建运行
          <ChevronDown className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
