import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Expand,
  Eye,
  Filter,
  GripVertical,
  Hand,
  Maximize2,
  MousePointer2,
  Play,
  RotateCcw,
  Save,
  Search,
  Undo2,
  ZoomIn,
} from "#lucide";
import type React from "react";
import { canvasNodes, eventLogs, nodeLibrary, runMetrics } from "../mockData";
import type { CanvasNode, LibraryNode } from "../types";
import { IconButton, MetricCard, Panel, PrimaryButton, SecondaryButton, StatusBadge, statusDotClass } from "./ui";

const iconColors = {
  blue: "bg-blue-50 text-blue-600 ring-blue-100 border-blue-200",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100 border-emerald-200",
  purple: "bg-purple-50 text-purple-600 ring-purple-100 border-purple-200",
  amber: "bg-amber-50 text-amber-600 ring-amber-100 border-amber-200",
  cyan: "bg-cyan-50 text-cyan-600 ring-cyan-100 border-cyan-200",
  slate: "bg-slate-50 text-slate-600 ring-slate-100 border-slate-200",
  orange: "bg-orange-50 text-orange-600 ring-orange-100 border-orange-200",
};

export function WorkflowHeader() {
  return (
    <Panel className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-blue-600">
            Orchestration Canvas <span className="text-adc-muted">/ 调度编排画布</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-adc-text">MNER 文献调研工作流</h1>
            <button type="button" className="text-adc-muted hover:text-blue-700" aria-label="编辑工作流标题">
              <ArrowRight className="h-4 w-4 rotate-[-35deg]" />
            </button>
            <StatusBadge status="Published" label="已发布" />
          </div>
          <p className="mt-2 text-sm text-adc-muted">自动化文献检索、分析与撰写的多智能体协同工作流</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <IconButton label="撤销">
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <IconButton label="重做">
            <RotateCcw className="h-4 w-4" />
          </IconButton>
          <SecondaryButton icon={<Save className="h-4 w-4" />}>Save</SecondaryButton>
          <PrimaryButton>Publish</PrimaryButton>
          <SecondaryButton>
            Version <span className="font-semibold text-adc-text">v1.2</span> <ChevronDown className="h-4 w-4" />
          </SecondaryButton>
          <SecondaryButton icon={<Eye className="h-4 w-4" />}>Preview</SecondaryButton>
          <PrimaryButton icon={<Play className="h-4 w-4" />}>Run Workflow</PrimaryButton>
        </div>
      </div>
    </Panel>
  );
}

export function NodeLibrary() {
  const groups: LibraryNode["group"][] = ["Agents", "Tools", "System"];
  return (
    <Panel className="flex h-[620px] flex-col overflow-hidden">
      <div className="border-b border-adc-border p-4">
        <h2 className="text-base font-semibold text-adc-text">Node Library</h2>
        <div className="mt-3 flex gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-adc-muted" />
            <input
              className="h-10 w-full rounded-lg border border-adc-border pl-9 pr-3 text-sm placeholder:text-adc-muted"
              placeholder="Search nodes..."
            />
          </label>
          <IconButton label="筛选节点">
            <Filter className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      <div className="adc-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
        {groups.map((group) => (
          <div key={group}>
            <div className="mb-2 flex items-center gap-1 text-xs font-semibold text-blue-700">
              <ChevronDown className="h-3.5 w-3.5" />
              {group} <span className="font-normal text-adc-muted">{group === "Agents" ? "智能体节点" : group === "Tools" ? "工具节点" : "系统节点"}</span>
            </div>
            <div className="space-y-2">
              {nodeLibrary
                .filter((node) => node.group === group)
                .map((node) => {
                  const Icon = node.icon;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className="flex w-full items-center gap-3 rounded-xl border border-adc-border bg-white p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50"
                    >
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${iconColors[node.color]}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-adc-text">{node.name}</div>
                        <div className="text-xs text-adc-muted">{node.subtitle}</div>
                      </div>
                      <GripVertical className="h-4 w-4 text-slate-400" />
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
        <div className="rounded-xl border border-dashed border-blue-300 bg-blue-50/50 px-3 py-2 text-center text-xs font-medium text-blue-700">
          Drag nodes to canvas<br />
          <span className="font-normal text-adc-muted">拖拽节点到画布</span>
        </div>
      </div>
    </Panel>
  );
}

export function WorkflowCanvas() {
  return (
    <Panel className="relative h-[620px] overflow-hidden">
      <div className="absolute left-4 top-[70px] z-20 rounded-lg border border-adc-border bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-soft">
        Workflow Canvas
      </div>
      <div className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-xl border border-adc-border bg-white/95 p-2 shadow-soft">
        <IconButton label="选择工具" active>
          <MousePointer2 className="h-4 w-4" />
        </IconButton>
        <IconButton label="拖拽工具">
          <Hand className="h-4 w-4" />
        </IconButton>
        <IconButton label="缩放">
          <ZoomIn className="h-4 w-4" />
        </IconButton>
        <IconButton label="适配视图">
          <Expand className="h-4 w-4" />
        </IconButton>
        <div className="h-6 w-px bg-adc-border" />
        <button type="button" className="px-2 text-sm font-medium text-adc-muted hover:text-blue-700">
          100%
        </button>
        <IconButton label="全屏">
          <Maximize2 className="h-4 w-4" />
        </IconButton>
      </div>

      <div className="absolute right-4 top-4 z-20 h-32 w-36 rounded-xl border border-blue-400 bg-white/95 p-3 shadow-soft">
        <MiniMap />
      </div>

      <div className="canvas-grid h-full overflow-auto">
        <div className="relative h-[620px] min-w-[720px]">
          <CanvasConnections />
          {canvasNodes.map((node) => (
            <CanvasNodeCard key={node.id} node={node} selected={node.id === "search"} />
          ))}
        </div>
      </div>
    </Panel>
  );
}

function CanvasConnections() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 720 620">
      <defs>
        <marker id="arrow" markerHeight="8" markerWidth="8" orient="auto" refX="6" refY="4">
          <path d="M0,0 L8,4 L0,8 Z" fill="#334155" />
        </marker>
        <marker id="arrow-orange" markerHeight="8" markerWidth="8" orient="auto" refX="6" refY="4">
          <path d="M0,0 L8,4 L0,8 Z" fill="#f97316" />
        </marker>
      </defs>
      <path d="M360 116 L360 136" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M360 202 L360 216 L180 216 L180 236" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M360 202 L360 216 L540 216 L540 236" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M180 302 L180 318 L360 318 L360 332" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M540 302 L540 318 L360 318 L360 332" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M360 398 L360 434" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M360 500 L360 546" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
      <path d="M450 467 L590 467 L590 486" stroke="#f97316" strokeWidth="2" strokeDasharray="6 5" markerEnd="url(#arrow-orange)" />
      <text x="382" y="528" fill="#16a34a" fontSize="12" fontWeight="700">
        通过
      </text>
      <text x="538" y="458" fill="#ef4444" fontSize="12" fontWeight="700">
        需修改
      </text>
    </svg>
  );
}

function CanvasNodeCard({ node, selected }: { node: CanvasNode; selected?: boolean }) {
  const Icon = node.icon;
  return (
    <button
      type="button"
      className={`absolute flex h-[66px] w-[180px] items-center gap-2 rounded-xl border bg-white px-3 text-left shadow-soft transition hover:-translate-y-0.5 ${
        selected ? "border-blue-500 ring-2 ring-blue-100" : node.status === "Waiting" ? "border-orange-300 border-dashed" : "border-adc-border"
      }`}
      style={{ left: node.x, top: node.y }}
    >
      <div className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 ${iconColors[node.color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600">{node.order}</span>
          <span className="truncate text-sm font-semibold text-adc-text">{node.name}</span>
          <span className={`ml-auto h-2 w-2 rounded-full ${statusDotClass(node.status)}`} />
        </div>
        <div className="mt-1 truncate text-xs text-adc-muted">{node.description}</div>
        <div className="mt-1 text-xs text-slate-500">{node.tokens}</div>
      </div>
    </button>
  );
}

function MiniMap() {
  return (
    <svg viewBox="0 0 120 96" className="h-full w-full">
      <path d="M60 15 L60 30 M60 30 L28 45 M60 30 L92 45 M28 45 L60 60 M92 45 L60 60 M60 60 L60 76" stroke="#94a3b8" strokeWidth="2" fill="none" />
      {[60, 60, 28, 92, 60, 60].map((x, index) => {
        const y = [8, 25, 42, 42, 58, 76][index];
        return <rect key={`${x}-${y}`} x={x - 12} y={y} width="24" height="10" rx="2" fill="#fff" stroke="#94a3b8" />;
      })}
    </svg>
  );
}

export function ConfigPanel() {
  return (
    <Panel className="h-[620px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Search className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-adc-text">Search Agent</h2>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <div className="text-xs text-adc-muted">节点已启用</div>
          </div>
        </div>
        <button type="button" className="text-adc-muted hover:text-slate-900" aria-label="关闭配置">
          ×
        </button>
      </div>

      <div className="border-b border-adc-border px-5">
        <div className="flex gap-2">
          {["配置", "输入/输出", "事件", "历史运行"].map((tab, index) => (
            <button
              key={tab}
              type="button"
              className={`px-3 py-3 text-sm font-medium ${
                index === 0 ? "border-b-2 border-blue-600 text-blue-700" : "text-adc-muted hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="adc-scrollbar h-[calc(100%-117px)] overflow-y-auto p-5">
        <FormField label="节点名称" counter="12/50">
          <input className="h-10 w-full rounded-lg border border-adc-border px-3 text-sm" value="Search Agent" readOnly />
        </FormField>
        <FormField label="描述" counter="16/200">
          <input className="h-10 w-full rounded-lg border border-adc-border px-3 text-sm" value="负责文献检索、重取与切片筛选" readOnly />
        </FormField>
        <FormField label="Prompt 提示词" action="编辑 Prompt">
          <textarea
            className="h-28 w-full resize-none rounded-lg border border-adc-border p-3 text-sm leading-6 text-slate-700"
            value="你是文献检索专家，请根据用户任务从权威数据库中检索相关文献，返回结构化结果，包含标题、作者、摘要、来源与链接。"
            readOnly
          />
        </FormField>

        <div className="mt-5 border-t border-adc-border pt-5">
          <div className="mb-3 text-sm font-semibold text-adc-text">模型与工具</div>
          <FormField label="模型">
            <select className="h-10 w-full rounded-lg border border-adc-border px-3 text-sm">
              <option>gpt-4o-mini 推荐</option>
            </select>
          </FormField>
          <div className="mt-3">
            <div className="mb-2 text-sm font-medium text-slate-700">工具权限</div>
            <div className="flex flex-wrap gap-2">
              {["Web Search", "ArXiv", "PubMed", "+2"].map((tool) => (
                <span key={tool} className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-adc-border pt-5">
          <div className="mb-3 text-sm font-semibold text-adc-text">参数配置</div>
          <Slider label="Temperature" value="0.40" minText="0" midText="0.3" maxText="1.0" />
          <Slider label="Max Tokens" value="8192" minText="1K" midText="8K" maxText="64K" />
        </div>

        <div className="mt-5 border-t border-adc-border pt-5">
          <div className="mb-3 text-sm font-semibold text-adc-text">重试策略</div>
          <div className="grid grid-cols-2 gap-3">
            <select className="h-10 rounded-lg border border-adc-border px-3 text-sm">
              <option>2 次</option>
            </select>
            <select className="h-10 rounded-lg border border-adc-border px-3 text-sm">
              <option>指数退避（2s, 4s, 8s）</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <SecondaryButton icon={<Play className="h-4 w-4" />}>测试节点</SecondaryButton>
          <PrimaryButton>保存配置</PrimaryButton>
        </div>
      </div>
    </Panel>
  );
}

function FormField({
  label,
  children,
  counter,
  action,
}: {
  label: string;
  children: React.ReactNode;
  counter?: string;
  action?: string;
}) {
  return (
    <label className="mt-4 block first:mt-0">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-xs text-adc-muted">{action ?? counter}</span>
      </div>
      {children}
    </label>
  );
}

function Slider({
  label,
  value,
  minText,
  midText,
  maxText,
}: {
  label: string;
  value: string;
  minText: string;
  midText: string;
  maxText: string;
}) {
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="rounded-md border border-adc-border px-2 py-1 text-xs text-slate-700">{value}</span>
      </div>
      <input type="range" min="0" max="100" defaultValue={label === "Temperature" ? 40 : 30} className="w-full accent-blue-600" />
      <div className="mt-1 flex justify-between text-xs text-adc-muted">
        <span>{minText}</span>
        <span>{midText}</span>
        <span>{maxText}</span>
      </div>
    </div>
  );
}

export function ExecutionSummary() {
  return (
    <Panel className="overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[230px_1fr_300px]">
        <div className="border-b border-adc-border p-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">Run Preview <span className="text-adc-muted">/ 运行预览</span></div>
          <div className="mt-4 space-y-3 text-sm">
            <PreviewRow label="当前 Run ID" value="#7f3c2a1e" badge="Live" />
            <PreviewRow label="Started" value="10:21:03" />
            <PreviewRow label="运行时长" value="00:03:24" />
            <PreviewRow label="Status" value="运行中" highlight />
            <PreviewRow label="Mode" value="逐步执行" />
          </div>
        </div>
        <div className="border-b border-adc-border p-4 lg:border-b-0">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-adc-text">
            Execution Summary <span className="font-normal text-adc-muted">执行摘要</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {canvasNodes.map((node, index) => (
              <div
                key={node.id}
                className={`min-w-[120px] rounded-lg border p-3 text-xs ${
                  node.id === "search" ? "border-blue-500 bg-blue-50" : "border-adc-border bg-white"
                }`}
              >
                <div className="font-semibold text-slate-800">{index + 1} {node.name}</div>
                <div className="mt-2 text-adc-muted">{node.id === "search" ? "10:21:11" : index < 2 ? "10:21:05" : "--"}</div>
                <div className="mt-1 text-adc-muted">{node.tokens}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-5">
            {runMetrics.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </div>
        </div>
        <div className="p-4 lg:border-l lg:border-adc-border">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-adc-text">事件日志</div>
            <button type="button" className="text-xs font-medium text-blue-600">查看全部</button>
          </div>
          <div className="space-y-3">
            {eventLogs.map((log) => (
              <div key={`${log.time}-${log.text}`} className="flex gap-3 text-sm">
                <div className="flex flex-col items-center">
                  <span className={`mt-1 h-2 w-2 rounded-full ${statusDotClass(log.status)}`} />
                  <span className="mt-1 h-7 w-px bg-adc-border" />
                </div>
                <div className="flex min-w-0 gap-3">
                  <span className="text-adc-muted">{log.time}</span>
                  <span className={log.status === "Running" ? "font-semibold text-blue-700" : "text-slate-700"}>{log.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function PreviewRow({ label, value, badge, highlight }: { label: string; value: string; badge?: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-adc-muted">{label}</span>
      <span className={`font-medium ${highlight ? "text-blue-700" : "text-slate-700"}`}>{value}</span>
      {badge ? <StatusBadge status="Live" label={badge} /> : null}
    </div>
  );
}
