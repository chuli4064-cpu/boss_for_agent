import { AlertCircle, BarChart3, Bot, BrainCircuit, Code2, Library, PenLine, Plus, RefreshCw, Search, ShieldCheck, Wrench, XCircle } from "#lucide";
import type { LucideIcon } from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createAgent, deleteAgent, listAgents, updateAgent } from "../api/agentsApi";
import { agents as mockAgents } from "../mockData";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { cn } from "../components/ui/cn";
import type { Agent } from "../types";

type AgentDto = Omit<Agent, "icon">;

const iconByType: Record<string, LucideIcon> = {
  planner: BrainCircuit,
  search: Search,
  analysis: BarChart3,
  writer: PenLine,
  reviewer: ShieldCheck,
  developer: Code2,
  tool: Wrench,
  memory: Library,
};

export function AgentHub() {
  const [agents, setAgents] = useState<AgentDto[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("全部");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");

  const loadAgents = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const nextAgents = await listAgents() as AgentDto[];
      setAgents(nextAgents);
      setSelectedId((current) => current || nextAgents[0]?.id || "");
      setIsFallback(false);
    } catch (caught) {
      const fallbackAgents = mockAgents.map(({ icon: _icon, ...agent }) => agent);
      setAgents(fallbackAgents);
      setSelectedId((current) => current || fallbackAgents[0]?.id || "");
      setIsFallback(true);
      setError(`${caught instanceof Error ? caught.message : "Agent 加载失败"}，已切换 mock fallback。`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  const visibleAgents = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return agents.filter((agent) => {
      const matchStatus = statusFilter === "全部" || agent.status === statusFilter;
      const matchKeyword = !keyword || [agent.name, agent.type, agent.description, agent.capabilityTags.join(" "), agent.tools.join(" ")].join(" ").toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });
  }, [agents, query, statusFilter]);

  const selectedAgent = agents.find((agent) => agent.id === selectedId) ?? visibleAgents[0] ?? null;

  async function handleCreate() {
    const name = window.prompt("请输入 Agent 名称");
    if (!name?.trim()) return;
    await mutate(async () => {
      if (isFallback) {
        const agent: AgentDto = {
          id: `local_agent_${Date.now()}`,
          name: name.trim(),
          type: "tool",
          status: "Online",
          description: "本地 fallback Agent",
          capabilityTags: ["MVP"],
          tools: ["HTTP"],
          reliability: "暂无数据",
          avgLatency: "-",
          costLevel: "Low",
          color: "blue",
        };
        setAgents((items) => [agent, ...items]);
        setSelectedId(agent.id);
        return;
      }
      const created = await createAgent({
        name: name.trim(),
        type: "tool",
        status: "Online",
        description: "通过 Agent Hub 新增",
        capabilityTags: ["MVP"],
        tools: ["HTTP"],
        reliability: "暂无数据",
        avgLatency: "-",
        costLevel: "Low",
        color: "blue",
      }) as AgentDto;
      await loadAgents();
      setSelectedId(created.id);
    });
  }

  async function handleToggle(agent: AgentDto) {
    await mutate(async () => {
      const nextStatus = agent.status === "Offline" ? "Online" : "Offline";
      if (isFallback) {
        setAgents((items) => items.map((item) => item.id === agent.id ? { ...item, status: nextStatus } : item));
        return;
      }
      await updateAgent(agent.id, { ...agent, status: nextStatus });
      await loadAgents();
    });
  }

  async function handleDelete(agent: AgentDto) {
    if (!window.confirm(`确认删除 ${agent.name}？`)) return;
    await mutate(async () => {
      if (isFallback) {
        setAgents((items) => items.filter((item) => item.id !== agent.id));
        setSelectedId("");
        return;
      }
      await deleteAgent(agent.id);
      await loadAgents();
      setSelectedId((current) => current === agent.id ? "" : current);
    });
  }

  async function mutate(task: () => Promise<void>) {
    setIsMutating(true);
    setError("");
    try {
      await task();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Agent 操作失败");
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-adc-text">Agent Hub</h1>
            <div className="mt-2 text-2xl font-medium text-slate-700">Agent 资产池</div>
            <p className="mt-3 text-sm text-adc-muted">从 SQLite MVP 后端读取 Agent 资产，支持基础新增、启停和删除。</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <HeroMetric label="Agent 总数" value={String(agents.length)} />
            <HeroMetric label="在线" value={String(agents.filter((item) => item.status === "Online").length)} />
            <HeroMetric label="运行中" value={String(agents.filter((item) => item.status === "Running").length)} />
            <HeroMetric label="工具绑定" value={String(agents.reduce((sum, item) => sum + item.tools.length, 0))} />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={loadAgents}>
              <RefreshCw className="h-4 w-4" />
              刷新
            </Button>
            <Button variant="primary" onClick={handleCreate} disabled={isMutating}>
              <Plus className="h-4 w-4" />
              新增 Agent
            </Button>
          </div>
        </div>
      </Card>

      {error ? <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700"><AlertCircle className="h-4 w-4" />{error}</div> : null}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-adc-border bg-white p-3 shadow-soft">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 Agent、能力或工具..." className="min-w-[260px] flex-1" />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border border-adc-border bg-white px-3 text-sm text-slate-700">
          {["全部", "Online", "Running", "Review", "Offline"].map((status) => <option key={status}>{status}</option>)}
        </select>
        <span className="text-sm text-adc-muted">{isFallback ? "mock fallback" : "SQLite API"}</span>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          {isLoading ? <Card className="p-8 text-sm text-adc-muted">正在加载 Agent...</Card> : null}
          {!isLoading && visibleAgents.length === 0 ? <Card className="p-8 text-sm text-adc-muted">暂无 Agent</Card> : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleAgents.map((agent) => (
              <AgentCard key={agent.id} agent={agent} selected={selectedAgent?.id === agent.id} onSelect={() => setSelectedId(agent.id)} />
            ))}
          </div>
        </div>

        <Card className="p-5">
          {selectedAgent ? (
            <AgentDetail agent={selectedAgent} isMutating={isMutating} onToggle={() => handleToggle(selectedAgent)} onDelete={() => handleDelete(selectedAgent)} />
          ) : (
            <div className="text-sm text-adc-muted">请选择一个 Agent</div>
          )}
        </Card>
      </div>
    </div>
  );
}

function AgentCard({ agent, selected, onSelect }: { agent: AgentDto; selected: boolean; onSelect: () => void }) {
  const Icon = iconByType[agent.type] ?? Bot;
  return (
    <button type="button" onClick={onSelect} className={cn("rounded-xl border bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-blue-300", selected ? "border-blue-500 ring-2 ring-blue-100" : "border-adc-border")}>
      <div className="flex items-start gap-3">
        <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", colorClass(agent.color))}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-adc-text">{agent.name}</div>
          <div className="mt-1 text-xs uppercase tracking-wide text-adc-muted">{agent.type}</div>
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm leading-6 text-adc-muted">{agent.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {agent.capabilityTags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{tag}</span>)}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs">
        <span className="font-semibold text-emerald-600">{agent.status}</span>
        <span className="text-adc-muted">{agent.reliability}</span>
      </div>
    </button>
  );
}

function AgentDetail({ agent, isMutating, onToggle, onDelete }: { agent: AgentDto; isMutating: boolean; onToggle: () => void; onDelete: () => void }) {
  const Icon = iconByType[agent.type] ?? Bot;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl", colorClass(agent.color))}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-adc-text">{agent.name}</h2>
          <p className="text-sm text-adc-muted">{agent.status} · {agent.type}</p>
        </div>
      </div>
      <Info label="描述" value={agent.description} />
      <Info label="能力" value={agent.capabilityTags.join(", ") || "-"} />
      <Info label="工具" value={agent.tools.join(", ") || "-"} />
      <div className="grid grid-cols-3 gap-3">
        <Mini label="可靠性" value={agent.reliability || "-"} />
        <Mini label="平均延迟" value={agent.avgLatency || "-"} />
        <Mini label="成本" value={agent.costLevel} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onToggle} disabled={isMutating}>
          {agent.status === "Offline" ? "启用" : "停用"}
        </Button>
        <Button variant="secondary" onClick={onDelete} disabled={isMutating} className="border-red-200 text-red-600 hover:bg-red-50">
          <XCircle className="h-4 w-4" />
          删除
        </Button>
      </div>
    </div>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-[112px] rounded-lg border border-adc-border bg-slate-50 px-3 py-2">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold text-adc-text">{value}</div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-adc-border bg-slate-50 p-3">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 text-sm font-medium leading-6 text-adc-text">{value}</div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 text-center">
      <div className="text-sm font-bold text-adc-text">{value}</div>
      <div className="mt-1 text-xs text-adc-muted">{label}</div>
    </div>
  );
}

function colorClass(color: AgentDto["color"]) {
  const classes: Record<AgentDto["color"], string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    purple: "bg-purple-50 text-purple-600",
    amber: "bg-amber-50 text-amber-600",
    cyan: "bg-cyan-50 text-cyan-600",
    slate: "bg-slate-100 text-slate-600",
  };
  return classes[color] ?? classes.blue;
}
