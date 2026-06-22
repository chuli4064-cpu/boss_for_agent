export type RunStatus = "已完成" | "运行中" | "排队中" | "失败" | "已取消";

export type RunStatTone = "blue" | "green" | "red" | "purple";

export interface RunStatItem {
  title: string;
  value: string;
  description: string;
  trendTone: "up" | "down" | "neutral";
  icon: "PlayCircle" | "CheckCircle" | "RefreshCw" | "XCircle" | "Clock";
  tone: RunStatTone;
}

export interface RunTabItem {
  label: string;
  status: RunStatus | "全部";
}

export interface RunRecord {
  id: string;
  taskName: string;
  workflow: string;
  initiator: string;
  status: RunStatus;
  startTime: string;
  endTime: string;
  duration: string;
  agentCount: number;
}

export interface RunTimelineStep {
  id: string;
  agent: string;
  description: string;
  time: string;
  duration: string;
  status: "完成" | "运行中" | "等待中" | "失败";
}

export interface RunDetail extends RunRecord {
  inputSummary: string;
  outputSummary: string;
  logs: string[];
  metadata: {
    priority: string;
    environment: string;
    trigger: string;
    traceId: string;
  };
  timeline: RunTimelineStep[];
}

export interface RunFilterOptions {
  workflows: string[];
  statuses: Array<RunStatus | "全部状态">;
  agents: string[];
}

export const runStats: RunStatItem[] = [
  {
    title: "运行总数",
    value: "1,248",
    description: "较昨日 ↑ 18.6%",
    trendTone: "up",
    icon: "PlayCircle",
    tone: "blue",
  },
  {
    title: "成功次数",
    value: "1,046",
    description: "成功率 83.9%",
    trendTone: "up",
    icon: "CheckCircle",
    tone: "green",
  },
  {
    title: "运行中",
    value: "12",
    description: "排队中 5",
    trendTone: "neutral",
    icon: "RefreshCw",
    tone: "blue",
  },
  {
    title: "失败次数",
    value: "190",
    description: "较昨日 ↓ 6.2%",
    trendTone: "down",
    icon: "XCircle",
    tone: "red",
  },
  {
    title: "平均耗时",
    value: "1m 42s",
    description: "较昨日 ↓ 8.4%",
    trendTone: "down",
    icon: "Clock",
    tone: "purple",
  },
];

export const runTabs: RunTabItem[] = [
  { label: "全部", status: "全部" },
  { label: "运行中", status: "运行中" },
  { label: "已完成", status: "已完成" },
  { label: "失败", status: "失败" },
  { label: "已取消", status: "已取消" },
];

export const runRecords: RunRecord[] = [
  {
    id: "#run_20250616_001",
    taskName: "市场调研报告生成",
    workflow: "Market Research Flow",
    initiator: "Admin",
    status: "已完成",
    startTime: "2025-06-16 10:21:03",
    endTime: "2025-06-16 10:23:37",
    duration: "2m 34s",
    agentCount: 5,
  },
  {
    id: "#run_20250616_002",
    taskName: "竞品分析任务",
    workflow: "Competitor Analysis",
    initiator: "张三",
    status: "已完成",
    startTime: "2025-06-16 10:15:42",
    endTime: "2025-06-16 10:17:00",
    duration: "1m 18s",
    agentCount: 4,
  },
  {
    id: "#run_20250616_003",
    taskName: "产品文档撰写",
    workflow: "Product Docs Flow",
    initiator: "李四",
    status: "运行中",
    startTime: "2025-06-16 10:28:11",
    endTime: "-",
    duration: "3m 12s",
    agentCount: 6,
  },
  {
    id: "#run_20250616_004",
    taskName: "用户反馈分析",
    workflow: "Feedback Analysis",
    initiator: "王五",
    status: "排队中",
    startTime: "-",
    endTime: "-",
    duration: "-",
    agentCount: 4,
  },
  {
    id: "#run_20250616_005",
    taskName: "技术方案生成",
    workflow: "Tech Solution Flow",
    initiator: "Admin",
    status: "已完成",
    startTime: "2025-06-16 09:58:31",
    endTime: "2025-06-16 10:02:16",
    duration: "3m 45s",
    agentCount: 5,
  },
  {
    id: "#run_20250616_006",
    taskName: "数据报表生成",
    workflow: "Data Report Flow",
    initiator: "赵六",
    status: "失败",
    startTime: "2025-06-16 09:47:22",
    endTime: "2025-06-16 09:48:10",
    duration: "48s",
    agentCount: 3,
  },
  {
    id: "#run_20250616_007",
    taskName: "行业趋势洞察",
    workflow: "Trend Insight Flow",
    initiator: "孙七",
    status: "已完成",
    startTime: "2025-06-16 09:32:18",
    endTime: "2025-06-16 09:34:23",
    duration: "2m 05s",
    agentCount: 4,
  },
  {
    id: "#run_20250616_008",
    taskName: "客户画像构建",
    workflow: "Customer Profile",
    initiator: "周八",
    status: "失败",
    startTime: "2025-06-16 09:22:09",
    endTime: "2025-06-16 09:23:11",
    duration: "1m 02s",
    agentCount: 5,
  },
  {
    id: "#run_20250616_009",
    taskName: "合同审核助手",
    workflow: "Contract Review Flow",
    initiator: "吴九",
    status: "已完成",
    startTime: "2025-06-16 09:10:55",
    endTime: "2025-06-16 09:12:32",
    duration: "1m 37s",
    agentCount: 3,
  },
  {
    id: "#run_20250616_010",
    taskName: "知识库问答增强",
    workflow: "RAG Enhance Flow",
    initiator: "Admin",
    status: "运行中",
    startTime: "2025-06-16 10:30:45",
    endTime: "-",
    duration: "1m 08s",
    agentCount: 4,
  },
];

export const runFilterOptions: RunFilterOptions = {
  workflows: [
    "全部工作流",
    "Market Research Flow",
    "Competitor Analysis",
    "Product Docs Flow",
    "Feedback Analysis",
    "Tech Solution Flow",
    "Data Report Flow",
    "Trend Insight Flow",
    "Customer Profile",
    "Contract Review Flow",
    "RAG Enhance Flow",
  ],
  statuses: ["全部状态", "已完成", "运行中", "排队中", "失败", "已取消"],
  agents: ["全部 Agent", "Planner Agent", "Search Agent", "Analysis Agent", "Writer Agent", "Reviewer Agent"],
};

const completedTimeline: RunTimelineStep[] = [
  {
    id: "planner",
    agent: "Planner Agent",
    description: "任务规划与拆解",
    time: "10:21:03",
    duration: "12s",
    status: "完成",
  },
  {
    id: "search",
    agent: "Search Agent",
    description: "信息检索与收集",
    time: "10:21:15",
    duration: "48s",
    status: "完成",
  },
  {
    id: "analysis",
    agent: "Analysis Agent",
    description: "数据分析与洞察",
    time: "10:22:03",
    duration: "52s",
    status: "完成",
  },
  {
    id: "writer",
    agent: "Writer Agent",
    description: "内容撰写与生成",
    time: "10:22:55",
    duration: "1m 06s",
    status: "完成",
  },
  {
    id: "reviewer",
    agent: "Reviewer Agent",
    description: "内容审核与优化",
    time: "10:23:45",
    duration: "16s",
    status: "完成",
  },
];

const runningTimeline: RunTimelineStep[] = [
  { id: "planner", agent: "Planner Agent", description: "任务规划与拆解", time: "10:28:11", duration: "10s", status: "完成" },
  { id: "search", agent: "Search Agent", description: "信息检索与收集", time: "10:28:21", duration: "54s", status: "完成" },
  { id: "analysis", agent: "Analysis Agent", description: "数据分析与洞察", time: "10:29:15", duration: "1m 34s", status: "运行中" },
  { id: "writer", agent: "Writer Agent", description: "内容撰写与生成", time: "-", duration: "-", status: "等待中" },
  { id: "reviewer", agent: "Reviewer Agent", description: "内容审核与优化", time: "-", duration: "-", status: "等待中" },
];

const failedTimeline: RunTimelineStep[] = [
  { id: "planner", agent: "Planner Agent", description: "任务规划与拆解", time: "09:47:22", duration: "8s", status: "完成" },
  { id: "search", agent: "Search Agent", description: "信息检索与收集", time: "09:47:30", duration: "21s", status: "完成" },
  { id: "analysis", agent: "Analysis Agent", description: "数据分析与洞察", time: "09:47:51", duration: "19s", status: "失败" },
  { id: "writer", agent: "Writer Agent", description: "内容撰写与生成", time: "-", duration: "-", status: "等待中" },
];

function buildDetail(record: RunRecord, timeline: RunTimelineStep[]): RunDetail {
  return {
    ...record,
    inputSummary: `${record.taskName} 的输入参数、工作流配置和 Agent 编排策略已归档。`,
    outputSummary: record.status === "失败" ? "运行中断，未生成完整结果。" : `${record.taskName} 已生成结构化运行结果和任务摘要。`,
    logs: [
      `[${record.startTime}] ${record.workflow} 已接收运行请求。`,
      `[${record.startTime}] Planner Agent 完成任务拆解。`,
      record.status === "失败" ? "[09:48:10] Analysis Agent 调用外部数据源失败。" : `[${record.endTime}] 运行任务结束。`,
    ],
    metadata: {
      priority: record.status === "排队中" ? "普通" : "高",
      environment: "production",
      trigger: record.initiator === "Admin" ? "手动创建" : "工作流触发",
      traceId: record.id.replace("#run_", "trace_"),
    },
    timeline,
  };
}

export const defaultSelectedRunId = "#run_20250616_001";

export const runDetails: Record<string, RunDetail> = Object.fromEntries(
  runRecords.map((record) => {
    let timeline = completedTimeline;
    if (record.status === "运行中" || record.status === "排队中") {
      timeline = runningTimeline;
    }
    if (record.status === "失败") {
      timeline = failedTimeline;
    }
    return [record.id, buildDetail(record, timeline)];
  }),
);
