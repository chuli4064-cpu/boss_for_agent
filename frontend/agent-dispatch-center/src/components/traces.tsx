import {
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Filter,
  Maximize2,
  Search,
  ToggleRight,
} from "#lucide";
import type React from "react";
import { recentRuns, timelineSteps, toolLogs } from "../mockData";
import type { RecentRun, TimelineStep, ToolLog } from "../types";
import { IconButton, Panel, StatusBadge, statusDotClass } from "./ui";

export function RecentRunsPanel() {
  return (
    <Panel className="h-[610px] overflow-hidden">
      <div className="border-b border-adc-border p-4">
        <h2 className="text-base font-semibold text-adc-text">Recent Runs <span className="font-normal text-adc-muted">近期运行</span></h2>
        <div className="mt-3 flex gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-adc-muted" />
            <input className="h-10 w-full rounded-lg border border-adc-border pl-9 pr-3 text-sm" placeholder="Search runs..." />
          </label>
          <IconButton label="筛选运行">
            <Filter className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="mt-3 grid grid-cols-4 rounded-lg border border-adc-border bg-slate-50 p-1 text-xs">
          {["All", "Running", "Completed", "Failed"].map((filter, index) => (
            <button
              key={filter}
              type="button"
              className={`rounded-md px-2 py-1.5 font-medium ${
                index === 0 ? "bg-white text-blue-700 shadow-sm" : "text-adc-muted hover:text-slate-900"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      <div className="adc-scrollbar h-[426px] space-y-2 overflow-y-auto p-3">
        {recentRuns.map((run, index) => (
          <RecentRunItem key={run.id} run={run} selected={index === 0} />
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-adc-border px-4 py-3 text-sm text-adc-muted">
        <span>1-8 of 128</span>
        <div className="flex items-center gap-2">
          <button type="button">‹</button>
          <span className="rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-blue-700">1</span>
          <button type="button">2</button>
          <button type="button">3</button>
          <span>...</span>
          <button type="button">16</button>
          <button type="button">›</button>
        </div>
      </div>
    </Panel>
  );
}

function RecentRunItem({ run, selected }: { run: RecentRun; selected?: boolean }) {
  return (
    <button
      type="button"
      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-blue-300 ${
        selected ? "border-blue-500 bg-blue-50/50" : "border-adc-border bg-white"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${statusDotClass(run.status)}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-adc-text">{run.id}</span>
          <StatusBadge status={run.status} />
        </div>
        <div className="mt-1 truncate text-sm text-adc-muted">{run.title}</div>
      </div>
      <span className="text-xs text-adc-muted">{run.time}</span>
    </button>
  );
}

export function RunTimeline() {
  return (
    <Panel className="h-[610px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <h2 className="text-base font-semibold text-adc-text">Execution Timeline <span className="font-normal text-adc-muted">执行时间线</span></h2>
        <div className="flex items-center gap-4 text-sm text-adc-muted">
          <span>Auto-refresh</span>
          <ToggleRight className="h-6 w-6 fill-blue-600 text-blue-600" />
          <button type="button" className="font-medium text-slate-600 hover:text-blue-700">Expand All</button>
          <ExternalLink className="h-4 w-4" />
        </div>
      </div>
      <div className="adc-scrollbar h-[548px] overflow-y-auto p-5">
        <div className="relative space-y-4">
          <div className="absolute left-[104px] top-9 h-[460px] w-px bg-adc-border" />
          {timelineSteps.map((step) => (
            <TimelineRow key={step.id} step={step} />
          ))}
        </div>
      </div>
    </Panel>
  );
}

function TimelineRow({ step }: { step: TimelineStep }) {
  const Icon = step.icon;
  return (
    <button
      type="button"
      className={`relative grid w-full grid-cols-[72px_40px_40px_minmax(0,1fr)_86px_54px_18px] items-center gap-3 rounded-xl border bg-white p-4 text-left transition hover:border-blue-300 ${
        step.selected ? "border-blue-500 ring-2 ring-blue-100" : "border-transparent"
      }`}
    >
      <div className="text-sm text-slate-600">
        <div>{step.time}</div>
        <div className="text-xs text-adc-muted">{step.offset}</div>
      </div>
      <div className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white text-lg font-semibold ${
        step.selected ? "border-blue-500 text-blue-700 ring-4 ring-blue-50" : "border-adc-border text-slate-700"
      }`}>
        {step.id}
      </div>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-adc-border bg-slate-50 text-blue-600">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-adc-text">{step.event}</div>
        <div className="mt-1 text-sm text-adc-muted">{step.description}</div>
      </div>
      <StatusBadge status={step.status} />
      <span className="text-right text-sm text-slate-600">{step.duration}</span>
      <ChevronDown className="h-4 w-4 text-adc-muted" />
    </button>
  );
}

export function StepDetailPanel() {
  const code = `{
  "query": "大模型 最新 论文 2024",
  "search_type": "web",
  "max_results": 5,
  "language": "zh-CN"
}`;
  return (
    <Panel className="h-[610px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div>
          <div className="text-base font-semibold text-adc-text">Step 3 / 8 <span className="ml-3 text-sm font-medium text-slate-600">Search Agent called web search</span></div>
          <div className="mt-3 flex gap-5 text-sm">
            <span className="text-adc-muted">Status <StatusBadge status="Running" /></span>
            <span className="text-adc-muted">Duration <span className="font-semibold text-adc-text">1.42s</span></span>
          </div>
        </div>
        <button type="button" className="text-adc-muted hover:text-slate-900" aria-label="关闭详情">×</button>
      </div>
      <div className="border-b border-adc-border px-5">
        <div className="flex gap-2 overflow-x-auto">
          {["Input", "Output", "Prompt", "Tool Calls", "Logs", "Metadata"].map((tab, index) => (
            <button
              key={tab}
              type="button"
              className={`shrink-0 px-3 py-3 text-sm font-medium ${
                index === 0 ? "border-b-2 border-blue-600 text-blue-700" : "text-adc-muted hover:text-slate-900"
              }`}
            >
              {tab}{tab === "Tool Calls" ? <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">2</span> : null}
            </button>
          ))}
        </div>
      </div>
      <div className="adc-scrollbar h-[496px] overflow-y-auto p-5">
        <DetailBox title="User Task">
          检索并分析大模型领域最新的论文、技术趋势和关键研究成果，生成结构化的调研报告。
        </DetailBox>
        <DetailBox title="Step Input" code>
          {code}
        </DetailBox>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <MiniMetric label="Tokens in/out" value="1,234 / 2,345" />
          <MiniMetric label="Latency" value="1.42s" />
          <MiniMetric label="Retries" value="0" />
          <MiniMetric label="Cost (USD)" value="$0.0213" />
        </div>

        <div className="mt-5">
          <div className="mb-2 text-sm font-semibold text-adc-text">Tool Calls</div>
          <div className="space-y-2">
            {[
              ["web_search", "args: { \"query\": \"大模型 最新 论文 2024\", \"max_results\": 5 }", "1.21s"],
              ["fetch_page_content", "args: { \"url\": \"https://arxiv.org/...\", \"max_tokens\": 1200 }", "0.21s"],
            ].map(([name, args, duration]) => (
              <div key={name} className="flex items-center gap-3 rounded-lg border border-adc-border bg-white px-3 py-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-adc-text">{name}</div>
                  <div className="truncate text-xs text-adc-muted">{args}</div>
                </div>
                <StatusBadge status="Completed" />
                <span className="text-sm text-slate-600">{duration}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold text-adc-text">Logs（最近 5 条）</div>
            <button type="button" className="text-xs font-medium text-blue-600">View All</button>
          </div>
          <div className="rounded-lg border border-adc-border bg-slate-50 p-3 font-mono text-xs text-slate-600">
            {[
              "10:21:05  Search Agent initiated",
              "10:21:05  Building search query...",
              "10:21:06  Calling web_search tool",
              "10:21:06  web_search completed (5 results)",
              "10:21:06  Extracting titles and snippets",
            ].map((line) => (
              <div key={line} className="flex justify-between gap-4 py-1">
                <span>{line}</span>
                <span className="font-sans text-blue-600">INFO</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function DetailBox({ title, children, code }: { title: string; children: React.ReactNode; code?: boolean }) {
  return (
    <div className="mt-4 first:mt-0">
      <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-700">
        {title}
        <Copy className="h-4 w-4 text-adc-muted" />
      </div>
      <div className={`rounded-lg border border-adc-border bg-white p-3 text-sm leading-6 text-slate-700 ${code ? "font-mono whitespace-pre-wrap text-blue-900" : ""}`}>
        {children}
      </div>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-adc-border bg-white p-3">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 text-sm font-semibold text-adc-text">{value}</div>
    </div>
  );
}

export function ToolLogsTable() {
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <h2 className="text-base font-semibold text-adc-text">Tool Invocation Logs <span className="font-normal text-adc-muted">工具调用日志</span></h2>
        <button type="button" className="text-sm font-medium text-blue-600">View All</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-adc-muted">
            <tr>
              {["Time", "Tool", "Agent", "Status", "Duration", "Tokens", "Cost (USD)"].map((head) => (
                <th key={head} className="px-5 py-3 font-medium">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-adc-border">
            {toolLogs.map((log) => (
              <ToolRow key={`${log.time}-${log.tool}`} log={log} />
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ToolRow({ log }: { log: ToolLog }) {
  return (
    <tr className="hover:bg-blue-50/40">
      <td className="px-5 py-3 text-slate-600">{log.time}</td>
      <td className="px-5 py-3 font-medium text-slate-700">{log.tool}</td>
      <td className="px-5 py-3 text-slate-600">{log.agent}</td>
      <td className="px-5 py-3"><StatusBadge status={log.status} /></td>
      <td className="px-5 py-3 text-slate-600">{log.duration}</td>
      <td className="px-5 py-3 text-slate-600">{log.tokens}</td>
      <td className="px-5 py-3 text-slate-600">{log.cost}</td>
    </tr>
  );
}

export function HandoffGraph() {
  const nodes = [
    ["User", "Completed"],
    ["Planner\nAgent", "Completed"],
    ["Search\nAgent", "Running"],
    ["Analysis\nAgent", "Running"],
    ["Writer\nAgent", "Waiting"],
    ["Reviewer\nAgent", "Waiting"],
    ["Human\nReview", "Pending"],
    ["Final\nResponse", "Pending"],
  ] as const;
  return (
    <Panel className="p-5">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-base font-semibold text-adc-text">Agent Handoff Graph <span className="font-normal text-adc-muted">智能体交接图</span></h2>
        <div className="flex items-center gap-2">
          <select className="h-9 rounded-lg border border-adc-border px-3 text-sm text-slate-700">
            <option>Left to Right</option>
          </select>
          <IconButton label="放大交接图">
            <Maximize2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="flex min-w-[780px] items-center gap-3 rounded-xl border border-adc-border bg-white p-5">
          {nodes.map(([label, status], index) => (
            <div key={label} className="flex items-center gap-3">
              <GraphNode label={label} status={status} />
              {index < nodes.length - 1 ? <ArrowConnector /> : null}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-5 rounded-xl border border-adc-border bg-white px-4 py-3 text-xs text-adc-muted">
        {["Completed 已完成", "Running 运行中", "Waiting 等待中", "Pending 待处理", "Error 错误"].map((item) => {
          const status = item.split(" ")[0] as "Completed" | "Running" | "Waiting" | "Pending" | "Error";
          return (
            <span key={item} className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${statusDotClass(status)}`} />
              {item}
            </span>
          );
        })}
      </div>
    </Panel>
  );
}

function GraphNode({ label, status }: { label: string; status: "Completed" | "Running" | "Waiting" | "Pending" }) {
  const border =
    status === "Completed"
      ? "border-emerald-500 text-emerald-700 bg-emerald-50"
      : status === "Running"
        ? "border-blue-500 text-blue-700 bg-blue-50"
        : status === "Waiting"
          ? "border-orange-400 border-dashed text-orange-700 bg-orange-50"
          : "border-slate-400 border-dashed text-slate-600 bg-slate-50";
  return (
    <div className={`relative flex h-16 w-20 items-center justify-center whitespace-pre-line rounded-xl border text-center text-sm font-semibold ${border}`}>
      {label}
      <span className={`absolute -bottom-6 h-3 w-3 rounded-full ring-4 ring-white ${statusDotClass(status)}`} />
    </div>
  );
}

function ArrowConnector() {
  return (
    <div className="flex items-center text-slate-500">
      <div className="h-px w-8 bg-slate-400" />
      <span className="-ml-1">›</span>
    </div>
  );
}
