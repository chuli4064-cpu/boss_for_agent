import {
  CalendarDays,
  ChevronRight,
  Copy,
  Grid2X2,
  List,
  MoreHorizontal,
  Search,
  Settings2,
} from "#lucide";
import type React from "react";
import { agentActivities, sparklinePoints } from "../mockData";
import type { Agent, AgentActivity } from "../types";
import { IconButton, Panel, PrimaryButton, SecondaryButton, StatusBadge, statusDotClass } from "./ui";

const colorClasses = {
  blue: "bg-blue-50 text-blue-600 ring-blue-100",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  purple: "bg-purple-50 text-purple-600 ring-purple-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
  cyan: "bg-cyan-50 text-cyan-600 ring-cyan-100",
  slate: "bg-slate-50 text-slate-600 ring-slate-100",
};

const costClass = {
  Low: "text-emerald-600",
  Medium: "text-amber-600",
  High: "text-red-600",
};

export function AgentCard({
  agent,
  selected,
  onSelect,
}: {
  agent: Agent;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = agent.icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative rounded-xl border bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-panel ${
        selected ? "border-blue-500 ring-2 ring-blue-100" : "border-adc-border"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${colorClasses[agent.color]}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-adc-text xl:text-sm">{agent.name}</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-adc-muted">
              <span className={`h-2 w-2 rounded-full ${statusDotClass(agent.status)}`} />
              {agent.status}
            </div>
            <div className="mt-1 line-clamp-1 text-xs text-adc-muted">{agent.description}</div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{agent.type}</span>
        {agent.capabilityTags.map((tag) => (
          <span key={tag} className="rounded-md border border-adc-border bg-slate-50 px-2 py-1 text-xs text-slate-600">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-3 border-t border-adc-border pt-3 text-xs text-adc-muted">
        <span className="font-medium text-slate-700">Tools</span>
        <span className="mx-2">•</span>
        {agent.tools.join("  •  ")}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
        <div>
          <div className="text-adc-muted">Reliability</div>
          <div className="mt-1 text-sm font-semibold text-slate-800">{agent.reliability}</div>
        </div>
        <div>
          <div className="text-adc-muted">Avg Latency</div>
          <div className="mt-1 text-sm font-semibold text-slate-800">{agent.avgLatency}</div>
        </div>
        <div>
          <div className="text-adc-muted">Cost Level</div>
          <div className={`mt-1 text-sm font-semibold ${costClass[agent.costLevel]}`}>{agent.costLevel}</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <AgentActionButton>测试</AgentActionButton>
        <AgentActionButton>配置</AgentActionButton>
        <AgentActionButton primary>加入工作流</AgentActionButton>
      </div>
    </button>
  );
}

function AgentActionButton({ children, primary }: { children: React.ReactNode; primary?: boolean }) {
  return (
    <span
      className={`inline-flex h-9 items-center justify-center rounded-lg border px-1 text-[11px] font-semibold leading-none transition whitespace-nowrap ${
        primary
          ? "border-blue-600 bg-blue-600 text-white group-hover:bg-blue-700"
          : "border-adc-border bg-white text-slate-700 group-hover:border-blue-200 group-hover:text-blue-700"
      }`}
    >
      {children}
    </span>
  );
}

export function AgentDetailPanel({ agent }: { agent: Agent }) {
  const Icon = agent.icon;
  return (
    <Panel className="sticky top-[76px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div className="text-sm font-semibold text-slate-700">当前选中</div>
        <MoreHorizontal className="h-5 w-5 text-adc-muted" />
      </div>

      <div className="px-5 py-5">
        <div className="flex items-center gap-4">
          <div className={`flex h-20 w-20 items-center justify-center rounded-2xl ring-1 ${colorClasses[agent.color]}`}>
            <Icon className="h-10 w-10" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-adc-text">{agent.name}</h2>
              <span className={`h-2 w-2 rounded-full ${statusDotClass(agent.status)}`} />
              <span className="text-sm font-medium text-emerald-600">{agent.status}</span>
            </div>
            <div className="mt-2">
              <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">{agent.type}</span>
            </div>
            <p className="mt-3 text-sm text-adc-muted">{agent.description}</p>
            <div className="mt-2 flex items-center gap-2 text-xs text-adc-muted">
              ID: {agent.id}
              <Copy className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-1 border-b border-adc-border">
          {["概览", "配置", "权限", "评估", "版本历史"].map((tab, index) => (
            <button
              key={tab}
              type="button"
              className={`px-4 py-2 text-sm font-medium ${
                index === 0
                  ? "border-b-2 border-blue-600 text-blue-700"
                  : "text-adc-muted hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4">
          <Panel className="p-4 shadow-none">
            <div className="text-base font-semibold text-adc-text">基本信息</div>
            <div className="mt-4 grid gap-5 2xl:grid-cols-[1fr_1.15fr]">
              <div className="space-y-3 text-sm">
                <InfoRow label="角色 (Role)" value="planner" />
                <InfoRow label="描述 (Description)" value="将复杂任务拆解为可执行的子任务，制定清晰的执行路径与依赖关系。" />
                <InfoRow label="版本 (Version)" value="v1.3.2" />
                <InfoRow label="创建时间 (Created)" value="2024-05-21 10:12:33" />
                <InfoRow label="最近更新 (Updated)" value="2024-06-01 09:41:22" />
              </div>
              <div className="rounded-xl border border-adc-border bg-slate-50 p-4 text-sm">
                <InfoRow label="输入 Schema (Input)" value="JSON Schema" chip />
                <InfoRow label="输出 Schema (Output)" value="JSON Schema" chip />
                <InfoRow label="接口 Schema" value="JSON Schema" chip />
                <InfoRow label="记忆 (Memory)" value="已启用" good />
                <InfoRow label="上下文窗口 (Context Window)" value="32K tokens" />
                <InfoRow label="默认模型 (Default Model)" value="gpt-4o-mini" />
                <InfoRow label="温度 (Temperature)" value="0.2" />
              </div>
            </div>
          </Panel>

          <Panel className="p-4 shadow-none">
            <div className="text-base font-semibold text-adc-text">权限 (Permissions)</div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Permission label="Read Data" status="允许" good />
              <Permission label="Write Data" status="允许" good />
              <Permission label="Use Tools" status="受限" />
              <Permission label="Internet Access" status="受限" />
            </div>
          </Panel>

          <Panel className="p-4 shadow-none">
            <div className="flex items-center justify-between">
              <div className="text-base font-semibold text-adc-text">运行统计（最近 7 天）</div>
              <CalendarDays className="h-4 w-4 text-adc-muted" />
            </div>
            <div className="mt-4 grid grid-cols-4 divide-x divide-adc-border rounded-xl border border-adc-border bg-white text-center">
              <Stat label="总运行次数" value="1,248" />
              <Stat label="成功率" value="98.7%" />
              <Stat label="Avg Latency" value="1.42s" />
              <Stat label="总成本" value="$12.84" delta="-8%" />
            </div>
            <svg viewBox="0 0 480 86" className="mt-5 h-24 w-full overflow-visible">
              <defs>
                <linearGradient id="sparkFill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#1677FF" stopOpacity="0.18" />
                  <stop offset="1" stopColor="#1677FF" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polyline points={sparklinePoints} fill="none" stroke="#1677FF" strokeWidth="3" strokeLinecap="round" />
              <polygon points={`0,86 ${sparklinePoints} 480,86`} fill="url(#sparkFill)" />
              {sparklinePoints.split(" ").map((point) => {
                const [x, y] = point.split(",");
                return <circle key={point} cx={x} cy={y} r="4" fill="#1677FF" stroke="#fff" strokeWidth="2" />;
              })}
            </svg>
          </Panel>
        </div>

        <div className="mt-5 flex gap-3">
          <PrimaryButton>打开配置</PrimaryButton>
          <SecondaryButton>
            <MoreHorizontal className="h-4 w-4" />
          </SecondaryButton>
        </div>
      </div>
    </Panel>
  );
}

function InfoRow({
  label,
  value,
  chip,
  good,
}: {
  label: string;
  value: string;
  chip?: boolean;
  good?: boolean;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-4 last:mb-0">
      <span className="text-adc-muted">{label}</span>
      <span
        className={`text-right text-sm ${
          chip ? "rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700" : good ? "font-medium text-emerald-600" : "text-slate-700"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Permission({ label, status, good }: { label: string; status: string; good?: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-adc-border bg-slate-50 px-3 py-2">
      <span className="text-adc-muted">{label}</span>
      <span className={good ? "font-medium text-emerald-600" : "font-medium text-amber-600"}>{status}</span>
    </div>
  );
}

function Stat({ label, value, delta }: { label: string; value: string; delta?: string }) {
  return (
    <div className="p-3">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 text-lg font-semibold text-adc-text">{value}</div>
      {delta ? <div className="text-xs font-medium text-emerald-600">{delta}</div> : null}
    </div>
  );
}

export function AgentToolbar() {
  const filters = ["全部", "Planner", "Search", "Analysis", "Writer", "Reviewer", "Tool"];
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-adc-border bg-white p-3 shadow-soft">
      <label className="relative min-w-[260px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-adc-muted" />
        <input
          className="h-10 w-full rounded-lg border border-adc-border bg-white pl-10 pr-3 text-sm text-adc-text placeholder:text-adc-muted"
          placeholder="搜索 Agent..."
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {filters.map((filter, index) => (
          <button
            key={filter}
            type="button"
            className={`h-10 rounded-lg border px-4 text-sm font-medium transition ${
              index === 0
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-adc-border bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>
      <select className="h-10 rounded-lg border border-adc-border bg-white px-3 text-sm text-slate-700">
        <option>排序：默认</option>
        <option>Reliability</option>
        <option>Avg Latency</option>
      </select>
      <div className="flex gap-2">
        <IconButton label="网格视图" active>
          <Grid2X2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="列表视图">
          <List className="h-4 w-4" />
        </IconButton>
      </div>
    </div>
  );
}

export function RecentAgentActivityTable() {
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div className="text-base font-semibold text-adc-text">最近活动（Recent Agent Activity）</div>
        <SecondaryButton>
          查看全部活动 <ChevronRight className="h-4 w-4" />
        </SecondaryButton>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs font-medium text-adc-muted">
            <tr>
              {["时间", "Agent", "事件", "状态", "耗时", "发起人", "备注", "操作"].map((head) => (
                <th key={head} className="px-5 py-3">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-adc-border">
            {agentActivities.map((item) => (
              <ActivityRow key={`${item.time}-${item.agent}`} item={item} />
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ActivityRow({ item }: { item: AgentActivity }) {
  return (
    <tr className="transition hover:bg-blue-50/40">
      <td className="px-5 py-3 font-medium text-slate-600">{item.time}</td>
      <td className="px-5 py-3 text-slate-700">{item.agent}</td>
      <td className="px-5 py-3 text-slate-700">{item.event}</td>
      <td className="px-5 py-3">
        <StatusBadge status={item.status} label={item.status === "Completed" ? "成功" : "审核中"} />
      </td>
      <td className="px-5 py-3 text-slate-600">{item.duration}</td>
      <td className="px-5 py-3 text-slate-600">{item.initiator}</td>
      <td className="px-5 py-3 text-slate-600">{item.note}</td>
      <td className="px-5 py-3">
        <button type="button" className="font-medium text-blue-600 hover:text-blue-700">
          详情
        </button>
      </td>
    </tr>
  );
}

export function AgentHero() {
  return (
    <Panel className="relative overflow-hidden p-7">
      <div className="relative z-10">
        <h1 className="text-4xl font-semibold tracking-tight text-adc-text">Agent Hub</h1>
        <div className="mt-2 text-2xl font-medium text-slate-700">Agent 资产池</div>
        <p className="mt-3 text-sm text-adc-muted">统一管理、配置与评估已有智能体</p>
      </div>
      <div className="absolute right-10 top-1/2 hidden -translate-y-1/2 lg:block">
        <div className="relative h-36 w-72">
          <div className="absolute left-20 top-4 h-24 w-24 rotate-45 rounded-2xl border border-blue-200 bg-blue-50 shadow-soft" />
          <div className="absolute left-28 top-9 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-200 bg-white text-blue-600 shadow-soft">
            <BrainIllustration />
          </div>
          <div className="absolute left-7 top-20 h-7 w-20 rounded-lg border border-blue-100 bg-white" />
          <div className="absolute right-6 top-18 h-8 w-24 rounded-lg border border-blue-100 bg-white" />
          <div className="absolute inset-0 rounded-[32px] bg-gradient-to-r from-transparent via-blue-50/70 to-blue-100/40" />
        </div>
      </div>
    </Panel>
  );
}

function BrainIllustration() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
      <Settings2 className="h-6 w-6" />
    </div>
  );
}
