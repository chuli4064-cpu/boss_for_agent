import {
  BarChart3,
  BrainCircuit,
  Database,
  FileText,
  GitBranch,
  GripVertical,
  PenLine,
  Route,
  Search,
  ShieldCheck,
  User,
  UserRound,
  Wrench,
} from "#lucide";
import type { LucideIcon } from "#lucide";
import type { Status } from "../types";

export type WorkflowNodeTone = "blue" | "green" | "teal" | "purple" | "orange" | "slate";

export interface WorkflowLibraryNode {
  id: string;
  name: string;
  subtitle: string;
  group: "Agents" | "Tools" | "System";
  icon: LucideIcon;
  tone: WorkflowNodeTone;
}

export interface WorkflowCanvasNode {
  id: string;
  order: number;
  name: string;
  description: string;
  tokens: string;
  icon: LucideIcon;
  tone: WorkflowNodeTone;
  status: Status;
  x: number;
  y: number;
  selected?: boolean;
  dashed?: boolean;
  meta?: string;
}

export interface WorkflowEdge {
  id: string;
  from: string;
  to: string;
  dashed?: boolean;
  label?: string;
  labelTone?: "green" | "orange";
}

export interface SelectedNodeConfig {
  name: string;
  subtitle: string;
  description: string;
  prompt: string;
  promptCount: string;
  model: string;
  temperature: number;
  maxTokens: number;
  maxRetries: string;
  backoff: string;
  tools: string[];
}

export interface RunPreviewStep {
  id: number;
  name: string;
  time: string;
  tokens: string;
  status: Status;
}

export interface WorkflowMetric {
  label: string;
  value: string;
  caption: string;
  delta: string;
  tone: "blue" | "green" | "red";
}

export interface WorkflowEventLog {
  time: string;
  text: string;
  status: Status;
}

export const workflowLibraryNodes: WorkflowLibraryNode[] = [
  { id: "user-input", name: "User Input", subtitle: "用户输入", group: "Agents", icon: User, tone: "purple" },
  { id: "planner", name: "Planner Agent", subtitle: "规划智能体", group: "Agents", icon: BrainCircuit, tone: "teal" },
  { id: "search", name: "Search Agent", subtitle: "检索智能体", group: "Agents", icon: Search, tone: "blue" },
  { id: "analysis", name: "Analysis Agent", subtitle: "分析智能体", group: "Agents", icon: BarChart3, tone: "green" },
  { id: "writer", name: "Writer Agent", subtitle: "撰写智能体", group: "Agents", icon: PenLine, tone: "purple" },
  { id: "reviewer", name: "Reviewer Agent", subtitle: "审核智能体", group: "Agents", icon: ShieldCheck, tone: "orange" },
  { id: "tool", name: "Tool Node", subtitle: "工具节点", group: "Tools", icon: Wrench, tone: "orange" },
  { id: "memory", name: "Memory Node", subtitle: "记忆节点", group: "System", icon: Database, tone: "green" },
  { id: "router", name: "Router", subtitle: "路由节点", group: "System", icon: Route, tone: "purple" },
  { id: "human", name: "Human Review", subtitle: "人工审核", group: "System", icon: UserRound, tone: "orange" },
  { id: "output", name: "Output", subtitle: "输出节点", group: "System", icon: FileText, tone: "blue" },
];

export const workflowCanvasNodes: WorkflowCanvasNode[] = [
  {
    id: "user",
    order: 1,
    name: "User Task",
    description: "用户任务",
    tokens: "1.2K tokens",
    icon: User,
    tone: "slate",
    status: "Completed",
    x: 300,
    y: 44,
  },
  {
    id: "planner",
    order: 2,
    name: "Planner Agent",
    description: "规划与拆解任务计划",
    tokens: "3.1K tokens",
    icon: BrainCircuit,
    tone: "teal",
    status: "Completed",
    x: 300,
    y: 132,
  },
  {
    id: "search",
    order: 3,
    name: "Search Agent",
    description: "文献检索与信息收集",
    tokens: "12.4K tokens",
    icon: Search,
    tone: "blue",
    status: "Running",
    selected: true,
    x: 120,
    y: 238,
  },
  {
    id: "analysis",
    order: 4,
    name: "Analysis Agent",
    description: "文献分析与洞察提炼",
    tokens: "8.7K tokens",
    icon: BarChart3,
    tone: "green",
    status: "Completed",
    x: 480,
    y: 238,
  },
  {
    id: "writer",
    order: 5,
    name: "Writer Agent",
    description: "撰写调研报告",
    tokens: "15.2K tokens",
    icon: PenLine,
    tone: "purple",
    status: "Waiting",
    x: 300,
    y: 344,
  },
  {
    id: "reviewer",
    order: 6,
    name: "Reviewer Agent",
    description: "审核与质量评估",
    tokens: "6.3K tokens",
    icon: ShieldCheck,
    tone: "orange",
    status: "Waiting",
    x: 300,
    y: 424,
  },
  {
    id: "human",
    order: 7,
    name: "Human Review",
    description: "人工审核与反馈",
    tokens: "2 reviewers",
    icon: UserRound,
    tone: "orange",
    status: "Waiting",
    dashed: true,
    meta: "1 comment",
    x: 540,
    y: 476,
  },
  {
    id: "output",
    order: 8,
    name: "Final Output",
    description: "最终输出报告",
    tokens: "2.1K tokens",
    icon: FileText,
    tone: "blue",
    status: "Waiting",
    x: 300,
    y: 528,
  },
];

export const workflowEdges: WorkflowEdge[] = [
  { id: "user-planner", from: "user", to: "planner" },
  { id: "planner-search", from: "planner", to: "search" },
  { id: "planner-analysis", from: "planner", to: "analysis" },
  { id: "search-writer", from: "search", to: "writer" },
  { id: "analysis-writer", from: "analysis", to: "writer" },
  { id: "writer-reviewer", from: "writer", to: "reviewer" },
  { id: "reviewer-output", from: "reviewer", to: "output", label: "通过", labelTone: "green" },
  { id: "reviewer-human", from: "reviewer", to: "human", dashed: true, label: "需修改", labelTone: "orange" },
];

export const selectedWorkflowNode: SelectedNodeConfig = {
  name: "Search Agent",
  subtitle: "节点配置",
  description: "负责文献检索、爬取与初步筛选",
  prompt:
    "你是文献检索专家，请根据用户任务从权威数据库中检索相关文献，返回结构化结果，包含标题、作者、摘要、来源与链接。",
  promptCount: "124/2000",
  model: "gpt-4o-mini",
  temperature: 0.4,
  maxTokens: 8192,
  maxRetries: "2 次",
  backoff: "指数退避（2s, 4s, 8s）",
  tools: ["Web Search", "ArXiv", "PubMed", "+2"],
};

export const runPreview = {
  runId: "#7f3c2a1e",
  started: "10:21:03",
  duration: "00:03:24",
  status: "运行中",
  mode: "逐步执行",
};

export const runPreviewSteps: RunPreviewStep[] = [
  { id: 1, name: "User Task", time: "10:21:03", tokens: "1.2k tokens", status: "Completed" },
  { id: 2, name: "Planner Agent", time: "10:21:05", tokens: "3.1k tokens", status: "Completed" },
  { id: 3, name: "Search Agent", time: "10:21:11", tokens: "12.4k tokens", status: "Running" },
  { id: 4, name: "Analysis Agent", time: "--", tokens: "8.7k tokens", status: "Waiting" },
  { id: 5, name: "Writer Agent", time: "--", tokens: "15.2k tokens", status: "Waiting" },
  { id: 6, name: "Reviewer Agent", time: "--", tokens: "6.3k tokens", status: "Waiting" },
  { id: 7, name: "Human Review", time: "--", tokens: "--", status: "Waiting" },
  { id: 8, name: "Final Output", time: "--", tokens: "--", status: "Waiting" },
];

export const workflowMetrics: WorkflowMetric[] = [
  { label: "Tokens（总计）", value: "42.1K", caption: "较前 50K", delta: "↓ 16%", tone: "green" },
  { label: "Latency（P95）", value: "1.42s", caption: "目标 < 2.0s", delta: "↓ 9%", tone: "green" },
  { label: "Total Cost", value: "$0.0874", caption: "预算 $0.20", delta: "↓ 12%", tone: "green" },
  { label: "Success Rate", value: "98.6%", caption: "目标 > 95%", delta: "↑ 2.1%", tone: "green" },
  { label: "Validation", value: "通过", caption: "策略检查", delta: "6/6", tone: "green" },
];

export const workflowEventLogs: WorkflowEventLog[] = [
  { time: "10:21:03", text: "工作流开始", status: "Completed" },
  { time: "10:21:05", text: "Planner Agent 完成", status: "Completed" },
  { time: "10:21:11", text: "Search Agent 开始运行", status: "Running" },
  { time: "10:21:13", text: "调用 Web Search 工具", status: "Running" },
  { time: "10:21:15", text: "检索到 23 篇文献", status: "Completed" },
];

export const dragHandleIcon = GripVertical;
