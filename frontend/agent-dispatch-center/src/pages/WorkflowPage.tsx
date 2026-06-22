import {
  BarChart3,
  BrainCircuit,
  Database,
  FileText,
  PenLine,
  Search,
  ShieldCheck,
  User,
  UserRound,
} from "#lucide";
import type { LucideIcon } from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getWorkflow, listWorkflows, updateWorkflow, type WorkflowDto } from "../api/workflowsApi";
import { ConfigPanel } from "../components/workflow/ConfigPanel";
import { EventLogPanel } from "../components/workflow/EventLogPanel";
import { NodeLibrary } from "../components/workflow/NodeLibrary";
import { RunPreviewPanel } from "../components/workflow/RunPreviewPanel";
import { WorkflowCanvas } from "../components/workflow/WorkflowCanvas";
import { WorkflowHeader } from "../components/workflow/WorkflowHeader";
import { workflowCanvasNodes, workflowEdges } from "../data/mockWorkflow";
import type { WorkflowCanvasNode, WorkflowEdge, WorkflowNodeTone } from "../data/mockWorkflow";
import type { Status } from "../types";

type WorkflowEvent = { time: string; text: string; status: "Running" | "Completed" };

const iconByKind: Record<string, LucideIcon> = {
  user: User,
  planner: BrainCircuit,
  search: Search,
  analysis: BarChart3,
  writer: PenLine,
  reviewer: ShieldCheck,
  human: UserRound,
  memory: Database,
  output: FileText,
};

export function WorkflowPage() {
  const [workflows, setWorkflows] = useState<WorkflowDto[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [notice, setNotice] = useState("");

  const loadWorkflows = useCallback(async () => {
    setIsLoading(true);
    setNotice("");
    try {
      const nextWorkflows = await listWorkflows();
      const first = nextWorkflows[0] ?? null;
      setWorkflows(nextWorkflows);
      setSelectedId((current) => current || first?.id || "");
      setSelectedWorkflow(first);
      setIsFallback(false);
      setNotice("工作流数据来自 SQLite MVP API");
    } catch (caught) {
      setIsFallback(true);
      const fallback = fallbackWorkflow();
      setWorkflows([fallback]);
      setSelectedId(fallback.id);
      setSelectedWorkflow(fallback);
      setNotice(`${caught instanceof Error ? caught.message : "工作流加载失败"}，已切换 mock fallback。`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkflows();
  }, [loadWorkflows]);

  useEffect(() => {
    if (!selectedId || isFallback) return;
    let cancelled = false;
    getWorkflow(selectedId)
      .then((workflow) => {
        if (!cancelled) setSelectedWorkflow(workflow);
      })
      .catch((caught) => setNotice(caught instanceof Error ? caught.message : "工作流详情加载失败"));
    return () => {
      cancelled = true;
    };
  }, [isFallback, selectedId]);

  const nodes = useMemo(() => normalizeNodes(selectedWorkflow?.nodes_json ?? selectedWorkflow?.nodes ?? []), [selectedWorkflow]);
  const edges = useMemo(() => normalizeEdges(selectedWorkflow?.edges_json ?? selectedWorkflow?.edges ?? []), [selectedWorkflow]);
  const selectedNode = nodes.find((node) => node.selected) ?? nodes[0] ?? null;
  const eventLogs = useMemo<WorkflowEvent[]>(() => {
    if (!selectedWorkflow) return [];
    return [
      { time: "API", text: `加载工作流 ${selectedWorkflow.name}`, status: "Completed" },
      { time: "API", text: `读取 ${nodes.length} 个节点、${edges.length} 条连线`, status: nodes.length ? "Completed" : "Running" },
    ];
  }, [edges.length, nodes.length, selectedWorkflow]);

  async function handleSaveCanvas() {
    if (!selectedWorkflow) {
      setNotice("暂无可保存的工作流。");
      return;
    }
    setIsSaving(true);
    try {
      if (isFallback) {
        setNotice("当前为 mock fallback，未写入后端。");
        return;
      }
      const saved = await updateWorkflow(selectedWorkflow.id, {
        ...selectedWorkflow,
        nodes_json: stripRuntimeNodeFields(nodes),
        edges_json: edges,
      });
      setSelectedWorkflow(saved);
      setNotice(`画布 JSON 已保存到 SQLite：${saved.id}`);
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "保存画布失败");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1680px] space-y-4">
      <WorkflowHeader
        name={selectedWorkflow?.name ?? (isLoading ? "正在加载工作流..." : "暂无工作流")}
        description={selectedWorkflow?.description ?? ""}
        status={selectedWorkflow?.status ?? ""}
        isSaving={isSaving}
        onSave={handleSaveCanvas}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-adc-border bg-white px-4 py-3 text-sm shadow-soft">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-adc-muted">{notice || "工作流画布已就绪"}</span>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {isFallback ? "mock fallback" : "真实 API"}
          </span>
        </div>
        <select
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          className="h-9 rounded-lg border border-adc-border bg-white px-3 text-sm text-adc-text"
        >
          {workflows.map((workflow) => (
            <option key={workflow.id} value={workflow.id}>{workflow.name}</option>
          ))}
        </select>
      </div>
      <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(220px,250px)_minmax(0,1fr)_minmax(300px,340px)]">
        <NodeLibrary />
        <WorkflowCanvas nodes={nodes} edges={edges} />
        <ConfigPanel node={selectedNode} />
      </div>
      <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <RunPreviewPanel workflowId={selectedWorkflow?.id ?? ""} nodes={nodes} edges={edges} />
        <EventLogPanel logs={eventLogs} />
      </div>
    </div>
  );
}

function normalizeNodes(rawNodes: unknown[]): WorkflowCanvasNode[] {
  if (!Array.isArray(rawNodes)) return [];
  return rawNodes.map((item, index) => {
    const raw = isRecord(item) ? item : {};
    const id = stringValue(raw.id) || `node_${index + 1}`;
    const kind = inferNodeKind(raw, id);
    return {
      id,
      order: numberValue(raw.order, index + 1),
      name: stringValue(raw.name) || labelForKind(kind),
      description: stringValue(raw.description) || stringValue(raw.type) || "后端工作流节点",
      tokens: stringValue(raw.tokens) || stringValue(raw.agentId) || "API node",
      icon: iconByKind[kind] ?? BrainCircuit,
      tone: toneForKind(kind),
      status: statusValue(raw.status, index),
      x: numberValue(raw.x, 260 + (index % 3) * 140),
      y: numberValue(raw.y, 60 + index * 100),
      selected: Boolean(raw.selected) || index === 0,
      dashed: Boolean(raw.dashed),
      meta: stringValue(raw.meta),
    };
  });
}

function normalizeEdges(rawEdges: unknown[]): WorkflowEdge[] {
  if (!Array.isArray(rawEdges)) return [];
  return rawEdges.flatMap((item, index) => {
    const raw = isRecord(item) ? item : {};
    const from = stringValue(raw.from ?? raw.source);
    const to = stringValue(raw.to ?? raw.target);
    if (!from || !to) return [];
    return [{
      id: stringValue(raw.id) || `edge_${index + 1}`,
      from,
      to,
      dashed: Boolean(raw.dashed),
      label: stringValue(raw.label),
      labelTone: raw.labelTone === "orange" ? "orange" : raw.labelTone === "green" ? "green" : undefined,
    }];
  });
}

function stripRuntimeNodeFields(nodes: WorkflowCanvasNode[]) {
  return nodes.map(({ icon: _icon, ...node }) => node);
}

function fallbackWorkflow(): WorkflowDto {
  return {
    id: "workflow_fallback",
    name: "本地调试工作流",
    description: "后端不可用时使用 mock fallback",
    status: "draft",
    owner: "Admin",
    nodes_json: stripRuntimeNodeFields(workflowCanvasNodes),
    edges_json: workflowEdges,
    nodes: stripRuntimeNodeFields(workflowCanvasNodes),
    edges: workflowEdges,
  };
}

function inferNodeKind(raw: Record<string, unknown>, id: string) {
  const text = `${id} ${stringValue(raw.type)} ${stringValue(raw.name)} ${stringValue(raw.agentId)}`.toLowerCase();
  if (text.includes("user")) return "user";
  if (text.includes("planner")) return "planner";
  if (text.includes("search")) return "search";
  if (text.includes("analysis")) return "analysis";
  if (text.includes("writer")) return "writer";
  if (text.includes("reviewer")) return "reviewer";
  if (text.includes("human")) return "human";
  if (text.includes("memory")) return "memory";
  if (text.includes("output")) return "output";
  return "planner";
}

function labelForKind(kind: string) {
  const labels: Record<string, string> = {
    user: "User Task",
    planner: "Planner Agent",
    search: "Search Agent",
    analysis: "Analysis Agent",
    writer: "Writer Agent",
    reviewer: "Reviewer Agent",
    human: "Human Review",
    memory: "Memory Node",
    output: "Final Output",
  };
  return labels[kind] ?? "Workflow Node";
}

function toneForKind(kind: string): WorkflowNodeTone {
  const tones: Record<string, WorkflowNodeTone> = {
    user: "slate",
    planner: "teal",
    search: "blue",
    analysis: "green",
    writer: "purple",
    reviewer: "orange",
    human: "orange",
    memory: "green",
    output: "blue",
  };
  return tones[kind] ?? "blue";
}

function statusValue(value: unknown, index: number): Status {
  const text = stringValue(value);
  const allowed: Status[] = ["Online", "Running", "Completed", "Waiting", "Review", "Offline", "Error", "Pending", "Live", "Published"];
  if (allowed.includes(text as Status)) return text as Status;
  return index === 0 ? "Completed" : "Waiting";
}

function stringValue(value: unknown) {
  return value == null ? "" : String(value);
}

function numberValue(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
