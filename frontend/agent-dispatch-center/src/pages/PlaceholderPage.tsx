import { Activity, Bot, Workflow } from "#lucide";
import type { PageKey } from "../types";
import { MetricCard, Panel, PrimaryButton } from "../components/ui";

export function PlaceholderPage({ page }: { page: PageKey }) {
  return (
    <div className="space-y-5">
      <Panel className="p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-adc-text">{page}</h1>
            <p className="mt-3 text-sm text-adc-muted">
              当前版本重点实现 Agent Hub、Orchestration Canvas 和 Run Trace。此页面保留同一套导航与视觉系统，便于后续扩展。
            </p>
          </div>
          <PrimaryButton>创建视图</PrimaryButton>
        </div>
      </Panel>
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard metric={{ label: "Active Agents", value: "8", caption: "mock data", icon: Bot }} />
        <MetricCard metric={{ label: "Running Workflows", value: "3", caption: "mock data", icon: Workflow }} />
        <MetricCard metric={{ label: "System Events", value: "128", caption: "mock data", icon: Activity }} />
      </div>
      <Panel className="p-6">
        <div className="text-base font-semibold text-adc-text">后续模块预留</div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {["权限策略", "工具注册", "运行报表", "模型网关", "审计日志", "成本统计"].map((item) => (
            <div key={item} className="rounded-xl border border-adc-border bg-slate-50 p-4 text-sm font-medium text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
