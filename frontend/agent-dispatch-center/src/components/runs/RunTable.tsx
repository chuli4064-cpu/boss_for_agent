import { Activity, Eye, FileText, MoreHorizontal } from "#lucide";
import type { ReactNode } from "react";
import type { RunRecord } from "../../data/mockRuns";
import { Pagination } from "../ui/Pagination";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

interface RunTableProps {
  runs: RunRecord[];
  selectedRunId: string;
  onSelectRun: (runId: string) => void;
}

export function RunTable({ runs, selectedRunId, onSelectRun }: RunTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-adc-border bg-white shadow-soft">
      <div className="adc-scrollbar overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="h-12 border-b border-adc-border bg-slate-50/70 text-xs font-semibold text-slate-500">
              <th className="w-10 px-4">
                <input type="checkbox" aria-label="选择全部运行" className="h-4 w-4 rounded border-slate-300 text-adc-primary" />
              </th>
              <th className="w-[150px] px-2">运行 ID</th>
              <th className="w-[150px] px-2">任务名称</th>
              <th className="w-[158px] px-2">工作流</th>
              <th className="w-[82px] px-2">发起人</th>
              <th className="w-[96px] px-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  状态
                </span>
              </th>
              <th className="w-[162px] px-2">开始时间</th>
              <th className="w-[80px] px-2">耗时</th>
              <th className="w-[78px] px-2">Agent 数</th>
              <th className="w-[104px] px-2">操作</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => {
              const selected = run.id === selectedRunId;
              return (
                <tr
                  key={run.id}
                  onClick={() => onSelectRun(run.id)}
                  className={cn(
                    "h-[54px] cursor-pointer border-b border-adc-border text-sm transition last:border-b-0 hover:bg-blue-50/60",
                    selected ? "bg-blue-50/80" : "bg-white",
                  )}
                >
                  <td className="px-4">
                    <input
                      type="checkbox"
                      checked={selected}
                      readOnly
                      aria-label={`选择 ${run.id}`}
                      className="h-4 w-4 rounded border-slate-300 text-adc-primary"
                    />
                  </td>
                  <td className="px-2">
                    <button type="button" className="font-medium text-adc-primary hover:underline">
                      {run.id}
                    </button>
                  </td>
                  <td className="px-2 font-medium text-adc-text">{run.taskName}</td>
                  <td className="px-2 text-adc-primary">{run.workflow}</td>
                  <td className="px-2 text-adc-text">{run.initiator}</td>
                  <td className="px-2">
                    <StatusBadge status={run.status} />
                  </td>
                  <td className="px-2 text-slate-700">{run.startTime}</td>
                  <td className="px-2 text-slate-700">{run.duration}</td>
                  <td className="px-2 text-center text-slate-700">{run.agentCount}</td>
                  <td className="px-2">
                    <div className="flex items-center gap-1">
                      <IconButton label="查看详情">
                        <Eye className="h-4 w-4" />
                      </IconButton>
                      <IconButton label="查看日志">
                        {run.status === "运行中" ? <Activity className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                      </IconButton>
                      <IconButton label="更多操作">
                        <MoreHorizontal className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination totalLabel="共 1,248 条记录" currentPage={1} pages={[1, 2, 3, 4, 5, "...", 125]} />
    </div>
  );
}

function IconButton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => event.stopPropagation()}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 transition hover:bg-adc-soft hover:text-adc-primary"
    >
      {children}
    </button>
  );
}
