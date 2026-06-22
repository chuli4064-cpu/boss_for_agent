import { AlertCircle, Database, Plus, RefreshCw, Wrench, XCircle } from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createTool, deleteTool, listTools, updateTool, type ToolDto } from "../api/toolsApi";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { cn } from "../components/ui/cn";

const fallbackTools: ToolDto[] = [
  { id: "fallback_web_search", name: "Web Search", category: "Search", status: "online", description: "本地 fallback 搜索工具", endpoint: "/tools/search", permissions: ["tool.search"], config: {} },
  { id: "fallback_sql", name: "Readonly SQL", category: "Database", status: "online", description: "本地 fallback 数据库工具", endpoint: "/tools/sql", permissions: ["database.query"], config: {} },
];

export function ToolsPage() {
  const [tools, setTools] = useState<ToolDto[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");

  const loadTools = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const nextTools = await listTools();
      setTools(nextTools);
      setSelectedId((current) => current || nextTools[0]?.id || "");
      setIsFallback(false);
    } catch (caught) {
      setTools(fallbackTools);
      setSelectedId((current) => current || fallbackTools[0]?.id || "");
      setIsFallback(true);
      setError(`${caught instanceof Error ? caught.message : "工具列表加载失败"}，已切换 mock fallback。`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTools();
  }, [loadTools]);

  const visibleTools = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return tools;
    return tools.filter((tool) => [tool.name, tool.category, tool.description, tool.endpoint].join(" ").toLowerCase().includes(keyword));
  }, [query, tools]);

  const selectedTool = tools.find((tool) => tool.id === selectedId) ?? visibleTools[0] ?? null;

  async function handleCreate() {
    const name = window.prompt("请输入工具名称");
    if (!name?.trim()) return;
    await mutate(async () => {
      if (isFallback) {
        const tool: ToolDto = { id: `local_tool_${Date.now()}`, name: name.trim(), category: "Custom", status: "online", description: "本地 fallback 工具", endpoint: "/tools/custom", permissions: [], config: {} };
        setTools((items) => [tool, ...items]);
        setSelectedId(tool.id);
        return;
      }
      const created = await createTool({ name: name.trim(), category: "Custom", status: "online", description: "通过 Tools 页面新增", endpoint: "/tools/custom", permissions: [] });
      await loadTools();
      setSelectedId(created.id);
    });
  }

  async function handleToggle(tool: ToolDto) {
    await mutate(async () => {
      const nextStatus = tool.status === "online" ? "offline" : "online";
      if (isFallback) {
        setTools((items) => items.map((item) => item.id === tool.id ? { ...item, status: nextStatus } : item));
        return;
      }
      await updateTool(tool.id, { ...tool, status: nextStatus });
      await loadTools();
    });
  }

  async function handleDelete(tool: ToolDto) {
    if (!window.confirm(`确认删除 ${tool.name}？`)) return;
    await mutate(async () => {
      if (isFallback) {
        setTools((items) => items.filter((item) => item.id !== tool.id));
        setSelectedId("");
        return;
      }
      await deleteTool(tool.id);
      await loadTools();
      setSelectedId((current) => current === tool.id ? "" : current);
    });
  }

  async function mutate(task: () => Promise<void>) {
    setIsMutating(true);
    setError("");
    try {
      await task();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "工具操作失败");
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">Tools Center</div>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-adc-text">工具中心</h1>
          <p className="mt-2 text-sm text-adc-muted">从 SQLite MVP 后端读取工具注册表，管理工具状态、权限和调用入口。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={loadTools}>
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
          <Button variant="primary" onClick={handleCreate} disabled={isMutating}>
            <Plus className="h-4 w-4" />
            新增工具
          </Button>
        </div>
      </div>

      {error ? <div className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700"><AlertCircle className="h-4 w-4" />{error}</div> : null}
      <div className="text-sm text-adc-muted">{isFallback ? "当前使用 mock fallback" : "数据来自 SQLite MVP API"}</div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="overflow-hidden">
          <div className="border-b border-adc-border p-4">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索工具名称、分类、描述或 endpoint..." />
          </div>
          {isLoading ? <div className="p-8 text-sm text-adc-muted">正在加载工具...</div> : null}
          {!isLoading && visibleTools.length === 0 ? <div className="p-8 text-sm text-adc-muted">暂无工具</div> : null}
          <div className="divide-y divide-adc-border">
            {visibleTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setSelectedId(tool.id)}
                className={cn("grid w-full grid-cols-[1fr_140px_120px] gap-4 px-5 py-4 text-left text-sm hover:bg-blue-50/40", selectedId === tool.id && "bg-blue-50")}
              >
                <span>
                  <span className="block font-semibold text-adc-text">{tool.name}</span>
                  <span className="mt-1 block text-xs text-adc-muted">{tool.description}</span>
                </span>
                <span className="text-slate-600">{tool.category}</span>
                <span className={cn("font-semibold", tool.status === "online" ? "text-emerald-600" : "text-slate-500")}>{tool.status}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          {selectedTool ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  {selectedTool.category.toLowerCase().includes("database") ? <Database className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
                </div>
                <div>
                  <h2 className="font-bold text-adc-text">{selectedTool.name}</h2>
                  <p className="text-sm text-adc-muted">{selectedTool.category}</p>
                </div>
              </div>
              <Info label="Endpoint" value={selectedTool.endpoint || "-"} />
              <Info label="权限" value={selectedTool.permissions.join(", ") || "-"} />
              <Info label="配置" value={JSON.stringify(selectedTool.config)} />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => handleToggle(selectedTool)} disabled={isMutating}>
                  {selectedTool.status === "online" ? "停用" : "启用"}
                </Button>
                <Button variant="secondary" onClick={() => handleDelete(selectedTool)} disabled={isMutating} className="border-red-200 text-red-600 hover:bg-red-50">
                  <XCircle className="h-4 w-4" />
                  删除
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-adc-muted">请选择一个工具</div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-adc-border bg-slate-50 p-3">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 break-words text-sm font-medium text-adc-text">{value}</div>
    </div>
  );
}
