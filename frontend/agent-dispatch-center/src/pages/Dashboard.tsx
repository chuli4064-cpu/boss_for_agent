import { AlertCircle, CalendarDays, ChevronDown, Plus, RefreshCw } from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ENABLE_MOCK_FALLBACK } from "../api/client";
import { getDashboardSummary } from "../api/dashboardApi";
import { Button } from "../components/ui/Button";
import { MetricCard } from "../components/dashboard/MetricCard";
import { RunningTaskList } from "../components/dashboard/RunningTaskList";
import { AgentStatusChart } from "../components/dashboard/AgentStatusChart";
import { RecentActivity } from "../components/dashboard/RecentActivity";
import { ResourceUsageCard } from "../components/dashboard/ResourceUsageCard";
import { CostTrendChart } from "../components/dashboard/CostTrendChart";
import { QuickActions } from "../components/dashboard/QuickActions";
import { dashboardFallback, dashboardFromSummary, type DashboardViewModel } from "../data/dashboardModel";
import type { DashboardSummaryDto, PageKey } from "../types";

interface DashboardProps {
  onNavigate: (page: PageKey) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [fallback, setFallback] = useState<DashboardViewModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const nextSummary = await getDashboardSummary();
      if (!isDashboardSummaryReady(nextSummary)) {
        throw new Error("后端缺少 Dashboard 字段，请重启 Node API 服务。");
      }
      setSummary(nextSummary);
      setFallback(null);
    } catch (caught) {
      if (ENABLE_MOCK_FALLBACK) {
        setSummary(null);
        setFallback(dashboardFallback());
        setError(`${caught instanceof Error ? caught.message : "首页仪表盘加载失败"}，已切换 mock fallback。`);
      } else {
        setError(caught instanceof Error ? caught.message : "首页仪表盘加载失败");
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const dashboard = useMemo(() => (summary ? dashboardFromSummary(summary) : fallback), [fallback, summary]);

  return (
    <div className="mx-auto max-w-[1480px]">
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-adc-text">你好，Admin</h1>
          <p className="mt-2 text-sm text-adc-muted">
            {dashboard ? `欢迎回来！${dashboard.healthText}，数据生成于 ${formatGeneratedAt(dashboard.generatedAt)}。` : "正在连接后端仪表盘接口。"}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            className="inline-flex h-10 min-w-[170px] items-center justify-between rounded-xl border border-adc-border bg-white px-4 text-sm font-medium text-adc-text shadow-sm hover:border-blue-200"
          >
            {dashboard?.workspaceLabel ?? "全部工作区"} <ChevronDown className="h-4 w-4 text-slate-500" />
          </button>
          <button
            type="button"
            className="inline-flex h-10 min-w-[260px] items-center justify-between rounded-xl border border-adc-border bg-white px-4 text-sm font-medium text-adc-text shadow-sm hover:border-blue-200"
          >
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-slate-500" />
              {dashboard?.dateRangeLabel ?? "近 7 天"}
            </span>
            <ChevronDown className="h-4 w-4 text-slate-500" />
          </button>
          <Button variant="primary" className="min-w-[126px]" onClick={() => onNavigate("Agents")}>
            <Plus className="h-4 w-4" />
            创建任务
          </Button>
        </div>
      </div>

      {error ? <DashboardNotice message={error} onRetry={loadDashboard} /> : null}

      {isLoading && !dashboard ? (
        <div className="rounded-2xl border border-adc-border bg-white p-8 text-sm text-adc-muted shadow-soft">
          正在加载后端仪表盘数据...
        </div>
      ) : null}

      {dashboard ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {dashboard.metrics.map((metric) => (
              <MetricCard key={metric.title} metric={metric} />
            ))}
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[1.18fr_0.98fr_340px]">
            <RunningTaskList tasks={dashboard.runningTasks} />
            <AgentStatusChart statuses={dashboard.agentStatuses} />
            <RecentActivity activities={dashboard.recentActivities} />
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.1fr_0.58fr]">
            <ResourceUsageCard items={dashboard.resourceUsage} />
            <CostTrendChart trend={dashboard.taskTrend} />
            <QuickActions actions={dashboard.quickActions} onAction={(action) => onNavigate(action.route)} />
          </div>
        </>
      ) : null}
    </div>
  );
}

function DashboardNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span className="inline-flex items-center gap-2">
        <AlertCircle className="h-4 w-4" />
        {message}
      </span>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold text-red-600 hover:bg-red-100">
        <RefreshCw className="h-4 w-4" />
        重试
      </button>
    </div>
  );
}

function formatGeneratedAt(value: string) {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return value || "-";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function isDashboardSummaryReady(summary: DashboardSummaryDto) {
  return (
    Array.isArray(summary.metric_cards) &&
    Array.isArray(summary.running_task_cards) &&
    Array.isArray(summary.agent_statuses) &&
    Array.isArray(summary.recent_activity_cards) &&
    Array.isArray(summary.resource_usage) &&
    Boolean(summary.task_trend) &&
    Array.isArray(summary.quick_actions)
  );
}
