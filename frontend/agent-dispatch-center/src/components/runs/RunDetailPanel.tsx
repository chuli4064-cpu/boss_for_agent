import { Copy, RotateCcw, ScrollText, X } from "#lucide";
import { useEffect, useState } from "react";
import type { RunDetail } from "../../data/mockRuns";
import { Button } from "../ui/Button";
import { Tabs } from "../ui/Tabs";
import { cn } from "../ui/cn";
import { RunProgressTimeline } from "./RunProgressTimeline";
import { StatusBadge } from "./StatusBadge";

interface RunDetailPanelProps {
  detail: RunDetail;
}

const detailTabs = ["执行流程", "输入/输出", "日志", "元数据"];

export function RunDetailPanel({ detail }: RunDetailPanelProps) {
  const [activeTab, setActiveTab] = useState(detailTabs[0]);

  useEffect(() => {
    setActiveTab(detailTabs[0]);
  }, [detail.id]);

  return (
    <aside className="flex h-full min-h-[720px] flex-col overflow-hidden rounded-2xl border border-adc-border bg-white shadow-soft">
      <div className="border-b border-adc-border p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-adc-text">运行详情</h2>
          <button type="button" className="rounded-lg p-1 text-slate-400 transition hover:bg-adc-soft hover:text-adc-primary" aria-label="关闭详情">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className={cn("h-2.5 w-2.5 rounded-full", detail.status === "失败" ? "bg-red-500" : "bg-emerald-500")} />
            <span className="truncate text-sm font-bold text-adc-text">{detail.id}</span>
            <button type="button" aria-label="复制运行 ID" className="text-slate-500 hover:text-adc-primary">
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <StatusBadge status={detail.status} />
        </div>

        <div className="mt-4">
          <p className="text-sm font-semibold text-adc-text">{detail.taskName}</p>
          <p className="mt-1 text-sm text-adc-primary">{detail.workflow}</p>
        </div>

        <dl className="mt-5 grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-3 text-sm">
          <dt className="text-adc-muted">发起人</dt>
          <dd className="text-right font-medium text-adc-text">{detail.initiator}</dd>
          <dt className="text-adc-muted">开始时间</dt>
          <dd className="text-right font-medium text-adc-text">{detail.startTime}</dd>
          <dt className="text-adc-muted">结束时间</dt>
          <dd className="text-right font-medium text-adc-text">{detail.endTime}</dd>
          <dt className="text-adc-muted">总耗时</dt>
          <dd className="text-right font-medium text-adc-text">{detail.duration}</dd>
          <dt className="text-adc-muted">Agent 数量</dt>
          <dd className="text-right font-medium text-adc-text">{detail.agentCount}</dd>
          <dt className="text-adc-muted">状态</dt>
          <dd className="flex justify-end">
            <StatusBadge status={detail.status} />
          </dd>
        </dl>
      </div>

      <div className="border-b border-adc-border px-4">
        <Tabs tabs={detailTabs} active={activeTab} onChange={setActiveTab} className="gap-0" />
      </div>

      <div className="adc-scrollbar flex-1 overflow-y-auto p-5">
        {activeTab === "执行流程" ? <RunProgressTimeline steps={detail.timeline} /> : null}
        {activeTab === "输入/输出" ? (
          <div className="space-y-3">
            <InfoBlock title="输入" content={detail.inputSummary} />
            <InfoBlock title="输出" content={detail.outputSummary} />
          </div>
        ) : null}
        {activeTab === "日志" ? (
          <div className="space-y-2">
            {detail.logs.map((log) => (
              <div key={log} className="rounded-xl border border-adc-border bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
                {log}
              </div>
            ))}
          </div>
        ) : null}
        {activeTab === "元数据" ? (
          <dl className="space-y-3 text-sm">
            {Object.entries(detail.metadata).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-xl border border-adc-border bg-slate-50 px-3 py-2">
                <dt className="text-adc-muted">{metadataLabels[key] ?? key}</dt>
                <dd className="font-medium text-adc-text">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      <div className="border-t border-adc-border p-5">
        <div className="grid gap-3">
          <Button variant="primary" className="w-full">
            <ScrollText className="h-4 w-4" />
            查看结果
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary">
              <RotateCcw className="h-4 w-4" />
              重新运行
            </Button>
            <Button variant="secondary">
              <Copy className="h-4 w-4" />
              复制运行
            </Button>
          </div>
          {detail.status === "运行中" ? (
            <Button variant="secondary" className="border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-600">
              取消任务
            </Button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

const metadataLabels: Record<string, string> = {
  priority: "优先级",
  environment: "运行环境",
  trigger: "触发方式",
  traceId: "追踪编号",
};

function InfoBlock({ title, content }: { title: string; content: string }) {
  return (
    <section className="rounded-xl border border-adc-border bg-slate-50 p-4">
      <h3 className="text-sm font-bold text-adc-text">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-adc-muted">{content}</p>
    </section>
  );
}
