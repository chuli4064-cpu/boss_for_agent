import {
  Activity,
  BookOpen,
  Bot,
  Boxes,
  Check,
  CirclePlay,
  ClipboardList,
  Database,
  Download,
  FileText,
  GitBranch,
  HelpCircle,
  LineChart,
  Network,
  Plus,
  Settings,
} from "#lucide";
import type { LucideIcon } from "#lucide";
import type {
  ActivityItem,
  AgentStatus,
  DashboardMetric,
  QuickAction,
  ResourceItem,
  RunningTask,
} from "./mockDashboard";
import {
  agentStatuses,
  costTrend,
  metrics,
  quickActions,
  recentActivities,
  resourceUsage,
  runningTasks,
} from "./mockDashboard";
import type { DashboardSummaryDto, DashboardTrendDto, PageKey } from "../types";

export interface DashboardTrend {
  title: string;
  label: string;
  total: string;
  change: string;
  dates: string[];
  values: number[];
}

export interface DashboardQuickAction extends QuickAction {
  route: PageKey;
}

export interface DashboardViewModel {
  generatedAt: string;
  workspaceLabel: string;
  dateRangeLabel: string;
  healthText: string;
  metrics: DashboardMetric[];
  runningTasks: RunningTask[];
  agentStatuses: AgentStatus[];
  recentActivities: ActivityItem[];
  resourceUsage: ResourceItem[];
  taskTrend: DashboardTrend;
  quickActions: DashboardQuickAction[];
}

const iconMap: Record<string, LucideIcon> = {
  activity: Activity,
  book_open: BookOpen,
  bot: Bot,
  boxes: Boxes,
  check: Check,
  circle_play: CirclePlay,
  clipboard_list: ClipboardList,
  database: Database,
  download: Download,
  file_text: FileText,
  git_branch: GitBranch,
  help_circle: HelpCircle,
  line_chart: LineChart,
  network: Network,
  plus: Plus,
  settings: Settings,
};

export function dashboardFromSummary(summary: DashboardSummaryDto): DashboardViewModel {
  const trend = dashboardTrendFromDto(summary.task_trend);
  return {
    generatedAt: summary.generated_at,
    workspaceLabel: `全部工作区（${summary.enabled_sites}/${summary.total_sites}）`,
    dateRangeLabel: dateRangeLabel(trend.dates),
    healthText: summary.system_status.status,
    metrics: summary.metric_cards.map((metric) => ({
      title: metric.title,
      value: metric.value,
      trend: metric.trend,
      trendTone: metric.trend_tone,
      icon: iconMap[metric.icon] ?? HelpCircle,
      iconTone: metric.icon_tone,
      chartType: metric.chart_type,
      chartTone: metric.chart_tone,
      values: ensureValues(metric.values),
    })),
    runningTasks: summary.running_task_cards.map((task) => ({
      title: task.title,
      tags: task.tags,
      status: task.status,
      progress: task.progress,
      icon: iconMap[task.icon] ?? ClipboardList,
      tone: task.tone,
    })),
    agentStatuses: summary.agent_statuses,
    recentActivities: summary.recent_activity_cards.map((activity) => ({
      title: activity.title,
      description: activity.description,
      time: activity.time,
      icon: iconMap[activity.icon] ?? HelpCircle,
      tone: activity.tone,
    })),
    resourceUsage: summary.resource_usage.map((item) => ({
      label: item.label,
      value: item.value,
      tone: item.tone,
      values: ensureValues(item.values),
    })),
    taskTrend: trend,
    quickActions: summary.quick_actions.map((action) => ({
      label: action.label,
      icon: iconMap[action.icon] ?? HelpCircle,
      tone: action.tone,
      route: action.route,
    })),
  };
}

export function dashboardFallback(): DashboardViewModel {
  return {
    generatedAt: new Date().toISOString(),
    workspaceLabel: "Mock fallback",
    dateRangeLabel: "近 7 天",
    healthText: "后端不可用，当前为本地 fallback",
    metrics,
    runningTasks,
    agentStatuses,
    recentActivities,
    resourceUsage,
    taskTrend: {
      title: "运行趋势",
      label: "Fallback",
      total: costTrend.total,
      change: costTrend.change,
      dates: costTrend.dates,
      values: costTrend.values,
    },
    quickActions: quickActions.map((action) => ({
      ...action,
      route: routeForAction(action.label),
    })),
  };
}

function dashboardTrendFromDto(trend: DashboardTrendDto): DashboardTrend {
  return {
    title: trend.title,
    label: trend.label,
    total: trend.total,
    change: trend.change,
    dates: trend.dates,
    values: ensureValues(trend.values),
  };
}

function ensureValues(values: number[]) {
  return values.length ? values : [0];
}

function dateRangeLabel(labels: string[]) {
  if (labels.length === 0) return "近 7 天";
  return `${labels[0]} ~ ${labels[labels.length - 1]}`;
}

function routeForAction(label: string): PageKey {
  if (label.includes("工作流")) return "Workflows";
  if (label.includes("Agent")) return "Agents";
  if (label.includes("数据")) return "Database";
  if (label.includes("文档")) return "Knowledge";
  if (label.includes("设置")) return "Settings";
  return "Runs";
}
