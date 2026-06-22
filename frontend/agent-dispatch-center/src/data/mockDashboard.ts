import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  Boxes,
  Check,
  ChevronRight,
  CirclePlay,
  ClipboardList,
  Database,
  Download,
  FileBarChart,
  FileText,
  GitBranch,
  HelpCircle,
  Home,
  LineChart,
  Network,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Wrench,
} from "#lucide";
import type { LucideIcon } from "#lucide";
import type { PageKey } from "../types";

export type DashboardStatus = "running" | "waiting" | "paused" | "success" | "error" | "online" | "idle" | "offline";

export interface SidebarItem {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  active?: boolean;
  route?: PageKey;
}

export interface DashboardMetric {
  title: string;
  value: string;
  trend: string;
  trendTone: "up" | "down" | "good";
  icon: LucideIcon;
  iconTone: "blue" | "purple" | "green" | "orange";
  chartType: "line" | "bar";
  chartTone: "blue" | "green" | "orange";
  values: number[];
}

export interface RunningTask {
  title: string;
  tags: string[];
  status: DashboardStatus;
  progress: number;
  icon: LucideIcon;
  tone: "blue" | "orange" | "green" | "purple" | "slate";
}

export interface AgentStatus {
  label: string;
  count: number;
  percent: string;
  color: string;
}

export interface ActivityItem {
  title: string;
  description: string;
  time: string;
  icon: LucideIcon;
  tone: "green" | "cyan" | "orange" | "amber" | "red" | "blue";
}

export interface ResourceItem {
  label: string;
  value: string;
  tone: "blue" | "green" | "purple";
  values: number[];
}

export interface QuickAction {
  label: string;
  icon: LucideIcon;
  tone: "blue" | "purple" | "green" | "orange" | "slate";
}

export const sidebarItems: SidebarItem[] = [
  { title: "仪表盘", subtitle: "Dashboard", icon: Home, route: "Dashboard" },
  { title: "Agent Hub", subtitle: "智能体资产管理", icon: Bot, route: "Agents" },
  { title: "编排中心", subtitle: "工作流编排", icon: Network, route: "Workflows" },
  { title: "运行中心", subtitle: "任务运行管理", icon: CirclePlay, route: "Runs" },
  { title: "运行监控", subtitle: "日志与追踪", icon: Activity, route: "Traces" },
  { title: "工具中心", subtitle: "工具与插件管理", icon: Wrench, route: "Tools" },
  { title: "知识中心", subtitle: "知识库与数据源", icon: BookOpen, route: "Knowledge" },
  { title: "数据库接入", subtitle: "数据源连接管理", icon: Database, route: "Database" },
  { title: "权限管理", subtitle: "角色与权限", icon: Shield, route: "Permissions" },
  { title: "系统设置", subtitle: "系统与集成设置", icon: Settings, route: "Settings" },
];

export const headerActions = {
  notificationCount: 12,
  icons: [Bell, HelpCircle, Settings],
};

export const metrics: DashboardMetric[] = [
  {
    title: "运行中的任务",
    value: "18",
    trend: "较昨日 ↑ 12%",
    trendTone: "up",
    icon: CirclePlay,
    iconTone: "blue",
    chartType: "line",
    chartTone: "blue",
    values: [12, 14, 18, 13, 15, 16, 20, 21, 19, 22, 24],
  },
  {
    title: "智能体总数",
    value: "56",
    trend: "较昨日 ↑ 8%",
    trendTone: "up",
    icon: Boxes,
    iconTone: "purple",
    chartType: "line",
    chartTone: "blue",
    values: [40, 42, 43, 45, 44, 48, 49, 52, 51, 54, 56],
  },
  {
    title: "成功率",
    value: "98.6%",
    trend: "较昨日 ↑ 1.2%",
    trendTone: "good",
    icon: Check,
    iconTone: "green",
    chartType: "line",
    chartTone: "green",
    values: [91, 92, 94, 90, 89, 93, 95, 92, 96, 98, 99],
  },
  {
    title: "今日调用次数",
    value: "12,429",
    trend: "较昨日 ↑ 18%",
    trendTone: "up",
    icon: FileText,
    iconTone: "orange",
    chartType: "bar",
    chartTone: "orange",
    values: [4, 6, 3, 8, 6, 9, 11, 7, 8, 14, 12],
  },
  {
    title: "总成本（今日）",
    value: "$128.52",
    trend: "较昨日 ↓ 5%",
    trendTone: "down",
    icon: LineChart,
    iconTone: "blue",
    chartType: "line",
    chartTone: "blue",
    values: [80, 86, 98, 74, 88, 103, 91, 106, 104, 92, 101],
  },
];

export const runningTasks: RunningTask[] = [
  {
    title: "MNER 文献调研工作流",
    tags: ["文献分析", "高优先级"],
    status: "running",
    progress: 45,
    icon: Boxes,
    tone: "blue",
  },
  {
    title: "竞品分析报告生成",
    tags: ["市场分析"],
    status: "running",
    progress: 20,
    icon: GitBranch,
    tone: "blue",
  },
  {
    title: "材料性能预测与分析",
    tags: ["数据分析"],
    status: "waiting",
    progress: 80,
    icon: SlidersHorizontal,
    tone: "orange",
  },
  {
    title: "行业趋势研究助手",
    tags: ["研究助手"],
    status: "running",
    progress: 90,
    icon: FileBarChart,
    tone: "green",
  },
  {
    title: "产品需求文档生成",
    tags: ["文档生成"],
    status: "paused",
    progress: 0,
    icon: ClipboardList,
    tone: "purple",
  },
];

export const agentStatuses: AgentStatus[] = [
  { label: "在线", count: 36, percent: "64.3%", color: "#16A34A" },
  { label: "运行中", count: 12, percent: "21.4%", color: "#1677FF" },
  { label: "空闲", count: 6, percent: "10.7%", color: "#94A3B8" },
  { label: "离线", count: 2, percent: "3.6%", color: "#EF4444" },
];

export const recentActivities: ActivityItem[] = [
  { title: "Search Agent 检索完成", description: "检索到 23 篇相关文献", time: "10:24:32", icon: GitBranch, tone: "green" },
  { title: "Analysis Agent 分析完成", description: "提取 12 个关键要点", time: "10:21:18", icon: Activity, tone: "cyan" },
  { title: "Writer Agent 生成完成", description: "生成报告初稿（2,842 字）", time: "10:18:45", icon: FileText, tone: "orange" },
  { title: "Reviewer Agent 审核中", description: "等待人工确认", time: "10:17:02", icon: ShieldCheck, tone: "amber" },
  { title: "Human Review 需要处理", description: "请前往任务 #7F3C2A1E 处理", time: "10:16:30", icon: Bell, tone: "red" },
  { title: "系统通知", description: "新版本 v1.2.0 已发布", time: "09:58:11", icon: HelpCircle, tone: "blue" },
  { title: "Tool 调用失败", description: "Web Search 超时", time: "09:45:22", icon: Wrench, tone: "red" },
];

export const resourceUsage: ResourceItem[] = [
  { label: "CPU 使用率", value: "32%", tone: "blue", values: [20, 28, 30, 44, 31, 36, 35, 27, 38, 34, 32] },
  { label: "内存使用率", value: "48%", tone: "green", values: [30, 40, 52, 44, 56, 38, 43, 35, 54, 51, 62, 48] },
  { label: "存储使用率", value: "26%", tone: "purple", values: [14, 20, 25, 18, 30, 24, 27, 20, 26, 22, 24] },
];

export const costTrend = {
  total: "$892.54",
  change: "较上周 ↑ 12.5%",
  dates: ["06-10", "06-11", "06-12", "06-13", "06-14", "06-15", "06-16"],
  values: [120, 180, 110, 235, 190, 215, 278],
};

export const quickActions: QuickAction[] = [
  { label: "创建任务", icon: Plus, tone: "blue" },
  { label: "创建工作流", icon: GitBranch, tone: "purple" },
  { label: "添加 Agent", icon: Bot, tone: "green" },
  { label: "导入数据", icon: Download, tone: "orange" },
  { label: "查看文档", icon: FileText, tone: "blue" },
  { label: "系统设置", icon: Settings, tone: "slate" },
];

export const systemStatus = {
  title: "系统状态",
  status: "全部正常运行",
  api: { label: "API 调用/今日", value: "12,429 / 50,000", percent: "24.9%", progress: 24.9 },
  storage: { label: "存储使用", value: "128GB / 500GB", percent: "25.6%", progress: 25.6 },
};

export const searchIcon = Search;
export const chevronRightIcon = ChevronRight;
