import {
  BarChart3,
  BrainCircuit,
  Clock,
  DollarSign,
  FileText,
  Flag,
  MessageSquare,
  PenLine,
  Search,
  ShieldCheck,
  Target,
  User,
  UserRound,
  Wrench,
} from "#lucide";
import type { LucideIcon } from "#lucide";
import type { Status } from "../types";

export interface TraceMetric {
  title: string;
  subtitle: string;
  value: string;
  description: string;
  trend?: string;
  trendTone?: "up" | "down";
  icon: LucideIcon;
  tone: "blue" | "purple" | "green";
}

export interface TraceRun {
  id: string;
  title: string;
  status: Status;
  time: string;
}

export interface TraceTimelineStep {
  id: number;
  time: string;
  offset: string;
  title: string;
  description: string;
  status: Status;
  duration: string;
  icon: LucideIcon;
  selected?: boolean;
}

export interface StepMetric {
  label: string;
  value: string;
}

export interface StepToolCall {
  name: string;
  args: string;
  status: Status;
  duration: string;
}

export interface StepLog {
  time: string;
  text: string;
  level: string;
}

export interface ToolInvocation {
  time: string;
  tool: string;
  agent: string;
  status: Status;
  duration: string;
  tokens: string;
  cost: string;
}

export interface HandoffNode {
  label: string;
  status: Status;
  active?: boolean;
}

export const traceMetrics: TraceMetric[] = [
  {
    title: "Duration",
    subtitle: "耗时",
    value: "00:03:12",
    description: "Started 10:21:03",
    icon: Clock,
    tone: "blue",
  },
  {
    title: "Tokens",
    subtitle: "令牌数",
    value: "12,845",
    description: "vs last run",
    trend: "▲ 8.7%",
    trendTone: "up",
    icon: FileText,
    tone: "purple",
  },
  {
    title: "Tool Calls",
    subtitle: "工具调用",
    value: "6",
    description: "vs last run",
    trend: "▲ 20%",
    trendTone: "up",
    icon: Wrench,
    tone: "green",
  },
  {
    title: "Cost",
    subtitle: "成本（USD）",
    value: "$0.1847",
    description: "vs last run",
    trend: "▼ 14%",
    trendTone: "down",
    icon: DollarSign,
    tone: "blue",
  },
  {
    title: "Current Stage",
    subtitle: "当前阶段",
    value: "Analysis Agent",
    description: "Extracting key points",
    icon: Target,
    tone: "blue",
  },
];

export const recentTraceRuns: TraceRun[] = [
  { id: "#7f3c2a1e", title: "论文调研任务", status: "Running", time: "10:21:03" },
  { id: "#5c9e1b7a", title: "竞品分析报告生成", status: "Completed", time: "Yesterday 16:45" },
  { id: "#3a7d2c4", title: "市场趋势洞察", status: "Completed", time: "Yesterday 11:32" },
  { id: "#2b8f54d1", title: "产品需求文档生成", status: "Waiting", time: "Yesterday 09:18" },
  { id: "#1e6a9c3b", title: "财报解读与总结", status: "Error", time: "May 21, 18:22" },
  { id: "#0d3f8e9c", title: "用户反馈分析报告", status: "Completed", time: "May 21, 15:07" },
  { id: "#c8a4e2f9", title: "行业研究报告生成", status: "Completed", time: "May 21, 10:11" },
  { id: "#b3d7c1a5", title: "投资决策辅助", status: "Completed", time: "May 20, 20:41" },
];

export const timelineSteps: TraceTimelineStep[] = [
  {
    id: 1,
    time: "10:21:03",
    offset: "+00:00:00",
    title: "User submitted task",
    description: "用户提交任务",
    status: "Completed",
    duration: "210ms",
    icon: MessageSquare,
  },
  {
    id: 2,
    time: "10:21:03",
    offset: "+00:00:02",
    title: "Planner Agent started",
    description: "Planner Agent 启动",
    status: "Completed",
    duration: "1.23s",
    icon: BrainCircuit,
  },
  {
    id: 3,
    time: "10:21:05",
    offset: "+00:00:04",
    title: "Search Agent called web search",
    description: "Search Agent 调用网页搜索",
    status: "Running",
    duration: "1.42s",
    icon: Search,
    selected: true,
  },
  {
    id: 4,
    time: "10:21:06",
    offset: "+00:00:05",
    title: "Analysis Agent extracted key points",
    description: "Analysis Agent 提取关键要点",
    status: "Running",
    duration: "2.81s",
    icon: BarChart3,
  },
  {
    id: 5,
    time: "10:21:08",
    offset: "+00:00:07",
    title: "Writer Agent drafted report",
    description: "Writer Agent 撰写报告",
    status: "Waiting",
    duration: "-",
    icon: PenLine,
  },
  {
    id: 6,
    time: "10:21:08",
    offset: "+00:00:07",
    title: "Reviewer Agent queued",
    description: "Reviewer Agent 排队中",
    status: "Waiting",
    duration: "-",
    icon: ShieldCheck,
  },
  {
    id: 7,
    time: "10:21:08",
    offset: "+00:00:07",
    title: "Human Review required",
    description: "需要人工审核",
    status: "Pending",
    duration: "-",
    icon: UserRound,
  },
  {
    id: 8,
    time: "10:21:08",
    offset: "+00:00:07",
    title: "Final response pending",
    description: "生成最终回复",
    status: "Pending",
    duration: "-",
    icon: Flag,
  },
];

export const stepDetail = {
  title: "Step 3 / 8",
  event: "Search Agent called web search",
  status: "Running" as Status,
  duration: "1.42s",
  userTask: "检索并分析大模型领域最新的论文、技术趋势和关键研究成果，生成结构化的调研报告。",
  inputJson: `{
  "query": "大模型 最新 论文 2024",
  "search_type": "web",
  "max_results": 5,
  "language": "zh-CN"
}`,
};

export const stepMetrics: StepMetric[] = [
  { label: "Tokens (in/out)", value: "1,234 / 2,345" },
  { label: "Latency 延迟", value: "1.42s" },
  { label: "Retries 重试", value: "0" },
  { label: "Cost (USD)", value: "$0.0213" },
];

export const stepToolCalls: StepToolCall[] = [
  {
    name: "web_search",
    args: 'args: { "query": "大模型 最新 论文 2024", "max_results": 5 }',
    status: "Completed",
    duration: "1.21s",
  },
  {
    name: "fetch_page_content",
    args: 'args: { "url": "https://arxiv.org/...", "max_tokens": 1200 }',
    status: "Completed",
    duration: "0.21s",
  },
];

export const stepLogs: StepLog[] = [
  { time: "10:21:05", text: "Search Agent initiated", level: "INFO" },
  { time: "10:21:05", text: "Building search query...", level: "INFO" },
  { time: "10:21:05", text: "Calling web_search tool", level: "INFO" },
  { time: "10:21:06", text: "web_search completed (5 results)", level: "INFO" },
  { time: "10:21:06", text: "Extracting titles and snippets", level: "INFO" },
];

export const toolInvocations: ToolInvocation[] = [
  { time: "10:21:05", tool: "web_search", agent: "Search Agent", status: "Completed", duration: "1.21s", tokens: "456", cost: "$0.0067" },
  { time: "10:21:06", tool: "fetch_page_content", agent: "Search Agent", status: "Completed", duration: "0.21s", tokens: "312", cost: "$0.0031" },
  { time: "10:21:07", tool: "summarize_content", agent: "Analysis Agent", status: "Running", duration: "-", tokens: "-", cost: "-" },
  { time: "10:21:07", tool: "store_intermediate", agent: "Analysis Agent", status: "Waiting", duration: "-", tokens: "-", cost: "-" },
];

export const handoffNodes: HandoffNode[] = [
  { label: "User", status: "Pending" },
  { label: "Planner\nAgent", status: "Completed" },
  { label: "Search\nAgent", status: "Completed" },
  { label: "Analysis\nAgent", status: "Running", active: true },
  { label: "Writer\nAgent", status: "Waiting" },
  { label: "Reviewer\nAgent", status: "Waiting" },
  { label: "Human\nReview", status: "Pending" },
  { label: "Final\nResponse", status: "Pending" },
];

export const handoffLegend: Array<{ status: Status; label: string }> = [
  { status: "Completed", label: "Completed 已完成" },
  { status: "Running", label: "Running 运行中" },
  { status: "Waiting", label: "Waiting 等待中" },
  { status: "Pending", label: "Pending 待处理" },
  { status: "Error", label: "Error 错误" },
];

export const handoffUserIcon = User;
