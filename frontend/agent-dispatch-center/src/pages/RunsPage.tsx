import { useCallback, useEffect, useMemo, useState } from "react";
import { runDetails, runFilterOptions, runRecords, runStats, runTabs, defaultSelectedRunId } from "../data/mockRuns";
import type { RunDetail, RunRecord, RunStatus } from "../data/mockRuns";
import { createRun, deleteRun, getRun, listRuns, updateRun } from "../api/runsApi";
import { RunDetailPanel } from "../components/runs/RunDetailPanel";
import { RunFilterBar } from "../components/runs/RunFilterBar";
import { RunStats } from "../components/runs/RunStats";
import { RunTable } from "../components/runs/RunTable";
import { RunsHeader } from "../components/runs/RunsHeader";
import { cn } from "../components/ui/cn";

export function RunsPage() {
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [details, setDetails] = useState<Record<string, RunDetail>>({});
  const [selectedRunId, setSelectedRunId] = useState("");
  const [activeStatus, setActiveStatus] = useState<RunStatus | "全部">("全部");
  const [searchValue, setSearchValue] = useState("");
  const [workflowValue, setWorkflowValue] = useState("全部工作流");
  const [statusValue, setStatusValue] = useState<RunStatus | "全部状态">("全部状态");
  const [agentValue, setAgentValue] = useState("全部 Agent");
  const [dateRange, setDateRange] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");

  const loadRuns = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const nextRuns = await listRuns();
      setRecords(nextRuns);
      setSelectedRunId((current) => current || nextRuns[0]?.id || "");
      setIsFallback(false);
    } catch (caught) {
      setError(`${caught instanceof Error ? caught.message : "Runs 加载失败"}，已切换 mock fallback。`);
      setRecords(runRecords);
      setDetails(runDetails);
      setSelectedRunId((current) => current || defaultSelectedRunId);
      setIsFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (!selectedRunId || details[selectedRunId] || isFallback) return;
    let cancelled = false;
    getRun(selectedRunId)
      .then((detail) => {
        if (!cancelled) setDetails((current) => ({ ...current, [selectedRunId]: detail }));
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "运行详情加载失败"));
    return () => {
      cancelled = true;
    };
  }, [details, isFallback, selectedRunId]);

  const visibleRuns = useMemo(() => {
    const keyword = searchValue.trim().toLowerCase();
    return records.filter((run) => {
      const matchesTab = activeStatus === "全部" || run.status === activeStatus;
      const matchesSearch =
        !keyword ||
        run.id.toLowerCase().includes(keyword) ||
        run.taskName.toLowerCase().includes(keyword) ||
        run.workflow.toLowerCase().includes(keyword) ||
        run.initiator.toLowerCase().includes(keyword);
      const matchesWorkflow = workflowValue === "全部工作流" || run.workflow === workflowValue;
      const matchesStatus = statusValue === "全部状态" || run.status === statusValue;
      return matchesTab && matchesSearch && matchesWorkflow && matchesStatus;
    });
  }, [activeStatus, records, searchValue, workflowValue, statusValue]);

  const selectedDetail = details[selectedRunId] ?? detailFromRecord(records.find((run) => run.id === selectedRunId));
  const stats = useMemo(() => buildRunStats(records), [records]);

  async function handleCreateRun() {
    setIsMutating(true);
    setError("");
    try {
      if (isFallback) {
        const fallbackRun: RunRecord = {
          id: `#local_${Date.now()}`,
          taskName: "本地调试运行",
          workflow: "Manual Flow",
          initiator: "Admin",
          status: "排队中",
          startTime: "-",
          endTime: "-",
          duration: "-",
          agentCount: 1,
        };
        setRecords((items) => [fallbackRun, ...items]);
        setSelectedRunId(fallbackRun.id);
      } else {
        const created = await createRun({
          taskName: "手动创建运行",
          workflow: "Manual Flow",
          initiator: "Admin",
          status: "排队中",
          agentCount: 1,
        });
        await loadRuns();
        setSelectedRunId(created.id);
        setDetails((current) => ({ ...current, [created.id]: created }));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "创建运行失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleUpdateSelectedStatus(status: RunStatus) {
    const current = records.find((run) => run.id === selectedRunId);
    const currentDetail = selectedDetail;
    if (!current || !currentDetail) return;
    setIsMutating(true);
    setError("");
    try {
      if (isFallback) {
        setRecords((items) => items.map((run) => run.id === current.id ? { ...run, status } : run));
        setDetails((items) => ({ ...items, [current.id]: { ...currentDetail, status } }));
      } else {
        const updated = await updateRun(current.id, { ...currentDetail, status });
        await loadRuns();
        setSelectedRunId(updated.id);
        setDetails((items) => ({ ...items, [updated.id]: updated }));
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "更新运行失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeleteSelectedRun() {
    const current = records.find((run) => run.id === selectedRunId);
    if (!current || !window.confirm(`确认删除运行 ${current.taskName}？`)) return;
    setIsMutating(true);
    setError("");
    try {
      if (isFallback) {
        setRecords((items) => items.filter((run) => run.id !== current.id));
        setDetails((items) => {
          const next = { ...items };
          delete next[current.id];
          return next;
        });
        setSelectedRunId("");
      } else {
        await deleteRun(current.id);
        setDetails((items) => {
          const next = { ...items };
          delete next[current.id];
          return next;
        });
        setSelectedRunId("");
        await loadRuns();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "删除运行失败");
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1480px] space-y-5">
      <RunsHeader />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-adc-muted">
          {isFallback ? "当前使用 mock fallback" : "数据来自 SQLite MVP API"}
        </div>
        <button
          type="button"
          onClick={handleCreateRun}
          disabled={isMutating}
          className="h-10 rounded-lg bg-adc-primary px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isMutating ? "创建中..." : "新增运行"}
        </button>
        <button
          type="button"
          onClick={() => handleUpdateSelectedStatus("已完成")}
          disabled={isMutating || !selectedRunId}
          className="h-10 rounded-lg border border-adc-border bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-60"
        >
          标记完成
        </button>
        <button
          type="button"
          onClick={handleDeleteSelectedRun}
          disabled={isMutating || !selectedRunId}
          className="h-10 rounded-lg border border-red-200 bg-white px-4 text-sm font-semibold text-red-600 disabled:opacity-60"
        >
          删除运行
        </button>
      </div>
      {error ? <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">{error}</div> : null}
      <RunStats stats={stats} />

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl bg-white px-4 shadow-soft ring-1 ring-adc-border">
            <div className="border-b border-adc-border">
              <div className="flex h-12 items-end gap-6">
                {runTabs.map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setActiveStatus(tab.status)}
                    className={cn(
                      "h-10 border-b-2 px-1 text-sm font-semibold transition",
                      activeStatus === tab.status
                        ? "border-adc-primary text-adc-primary"
                        : "border-transparent text-slate-600 hover:text-adc-primary",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <RunFilterBar
              options={runFilterOptions}
              searchValue={searchValue}
              workflowValue={workflowValue}
              statusValue={statusValue}
              agentValue={agentValue}
              dateRange={dateRange}
              onSearchChange={setSearchValue}
              onWorkflowChange={setWorkflowValue}
              onStatusChange={setStatusValue}
              onAgentChange={setAgentValue}
              onDateRangeChange={setDateRange}
            />
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-adc-border bg-white p-8 text-sm text-adc-muted shadow-soft">正在加载运行记录...</div>
          ) : visibleRuns.length === 0 ? (
            <div className="rounded-2xl border border-adc-border bg-white p-8 text-sm text-adc-muted shadow-soft">暂无运行记录</div>
          ) : (
            <RunTable runs={visibleRuns} selectedRunId={selectedRunId} onSelectRun={setSelectedRunId} />
          )}
        </div>

        {selectedDetail ? <RunDetailPanel detail={selectedDetail} /> : null}
      </section>
    </div>
  );
}

function buildRunStats(records: RunRecord[]) {
  if (!records.length) return runStats.map((item) => ({ ...item, value: "0", description: "暂无数据" }));
  const completed = records.filter((run) => run.status === "已完成").length;
  const running = records.filter((run) => run.status === "运行中").length;
  const queued = records.filter((run) => run.status === "排队中").length;
  const failed = records.filter((run) => run.status === "失败").length;
  const successRate = Math.round((completed / records.length) * 1000) / 10;
  return [
    { ...runStats[0], value: String(records.length), description: "SQLite 持久化运行" },
    { ...runStats[1], value: String(completed), description: `成功率 ${successRate}%` },
    { ...runStats[2], value: String(running), description: `排队中 ${queued}` },
    { ...runStats[3], value: String(failed), description: "来自后端 API" },
    { ...runStats[4], value: "-", description: "后续接真实耗时聚合" },
  ];
}

function detailFromRecord(record: RunRecord | undefined): RunDetail | undefined {
  if (!record) return undefined;
  return {
    ...record,
    inputSummary: `${record.taskName} 的输入参数已从后端加载。`,
    outputSummary: record.status === "失败" ? "运行失败，暂无完整输出。" : "运行结果等待详情接口加载。",
    logs: [],
    metadata: {
      priority: "普通",
      environment: "production",
      trigger: "API",
      traceId: record.id,
    },
    timeline: [],
  };
}
