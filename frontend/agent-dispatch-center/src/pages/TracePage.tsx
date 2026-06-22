import { CheckCircle2, Clock3, Download, Loader2, PlayCircle, RefreshCw, XCircle } from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import { listRuns, listRunSteps } from "../api/runsApi";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { cn } from "../components/ui/cn";
import { runRecords as fallbackRuns, runDetails as fallbackDetails } from "../data/mockRuns";
import type { RunRecord, RunTimelineStep } from "../data/mockRuns";

type TraceStep = RunTimelineStep & { logs?: string[]; orderIndex?: number };

export function TracePage() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [selectedRunId, setSelectedRunId] = useState("");
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStepLoading, setIsStepLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [notice, setNotice] = useState("");

  const loadRuns = useCallback(async () => {
    setIsLoading(true);
    setNotice("");
    try {
      const nextRuns = await listRuns();
      setRuns(nextRuns);
      setSelectedRunId((current) => current || nextRuns[0]?.id || "");
      setIsFallback(false);
      setNotice("Trace 数据来自 SQLite MVP API");
    } catch (caught) {
      setRuns(fallbackRuns);
      setSelectedRunId((current) => current || fallbackRuns[0]?.id || "");
      setIsFallback(true);
      setNotice(`${caught instanceof Error ? caught.message : "Trace 加载失败"}，已切换 mock fallback。`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (!selectedRunId) {
      setSteps([]);
      return;
    }
    setIsStepLoading(true);
    if (isFallback) {
      setSteps(fallbackDetails[selectedRunId]?.timeline ?? []);
      setIsStepLoading(false);
      return;
    }
    let cancelled = false;
    listRunSteps(selectedRunId)
      .then((nextSteps) => {
          if (!cancelled) setSteps(nextSteps as TraceStep[]);
      })
      .catch((caught) => {
        if (!cancelled) {
          setSteps([]);
          setNotice(caught instanceof Error ? caught.message : "run_steps 加载失败");
        }
      })
      .finally(() => {
        if (!cancelled) setIsStepLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isFallback, selectedRunId]);

  const selectedRun = useMemo(() => runs.find((run) => run.id === selectedRunId) ?? null, [runs, selectedRunId]);
  const stepStats = useMemo(() => {
    const completed = steps.filter((step) => step.status === "完成").length;
    const running = steps.filter((step) => step.status === "运行中").length;
    const failed = steps.filter((step) => step.status === "失败").length;
    return { completed, running, failed };
  }, [steps]);

  return (
    <div className="mx-auto max-w-[1680px] space-y-4">
      <section className="rounded-2xl border border-adc-border bg-white px-5 py-4 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-adc-primary">
              Run Trace <span className="font-medium text-adc-muted">/ 调用链追踪</span>
            </div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-adc-text">
              {selectedRun?.taskName ?? (isLoading ? "正在加载运行链路..." : "暂无运行链路")}
            </h1>
            <p className="mt-2 text-sm text-adc-muted">{notice || "展示后端持久化 run_steps，不再使用静态调用链数据作为主数据源。"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", isFallback ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700")}>
              {isFallback ? "mock fallback" : "真实 API"}
            </span>
            <Button variant="secondary" className="rounded-xl" onClick={loadRuns}>
              <RefreshCw className="h-4 w-4" />
              刷新
            </Button>
            <Button variant="secondary" className="rounded-xl">
              <Download className="h-4 w-4" />
              Export Trace
            </Button>
          </div>
        </div>
      </section>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
          <div className="border-b border-adc-border p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-adc-text">运行记录</h2>
              <span className="text-xs text-adc-muted">{runs.length} runs</span>
            </div>
          </div>
          <div className="adc-scrollbar max-h-[680px] space-y-2 overflow-y-auto p-3">
            {isLoading ? <LoadingLine text="正在加载运行记录..." /> : null}
            {!isLoading && runs.length === 0 ? <EmptyLine text="暂无运行记录" /> : null}
            {runs.map((run) => (
              <button
                key={run.id}
                type="button"
                onClick={() => setSelectedRunId(run.id)}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50",
                  selectedRunId === run.id ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-adc-border bg-white",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-bold text-adc-text">{run.taskName}</span>
                  <StatusPill status={run.status} />
                </div>
                <div className="mt-2 truncate text-xs text-adc-muted">{run.workflow} · {run.id}</div>
              </button>
            ))}
          </div>
        </Card>

        <section className="space-y-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Metric title="Steps" value={steps.length} />
            <Metric title="Completed" value={stepStats.completed} tone="green" />
            <Metric title="Running" value={stepStats.running} tone="blue" />
            <Metric title="Failed" value={stepStats.failed} tone="red" />
          </div>

          <Card className="overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
            <div className="border-b border-adc-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-adc-text">Run Steps 时间线</h2>
                  <p className="mt-1 text-xs text-adc-muted">{selectedRun ? `${selectedRun.id} · ${selectedRun.status}` : "请选择运行记录"}</p>
                </div>
                {isStepLoading ? <Loader2 className="h-4 w-4 animate-spin text-adc-primary" /> : null}
              </div>
            </div>
            <div className="space-y-3 p-4">
              {isStepLoading ? <LoadingLine text="正在加载 run_steps..." /> : null}
              {!isStepLoading && steps.length === 0 ? <EmptyLine text="暂无 run_steps 数据" /> : null}
              {steps.map((step, index) => (
                <div key={step.id} className="grid gap-3 rounded-xl border border-adc-border bg-white p-4 md:grid-cols-[48px_minmax(0,1fr)_160px]">
                  <div className="flex flex-col items-center">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">{index + 1}</span>
                    {index < steps.length - 1 ? <span className="mt-2 h-10 w-px bg-adc-border" /> : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-adc-text">{step.agent}</h3>
                      <StatusPill status={step.status} />
                    </div>
                    <p className="mt-2 text-sm leading-6 text-adc-muted">{step.description}</p>
                    {Array.isArray(step.logs) && step.logs.length ? (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 font-mono text-xs leading-5 text-slate-600">
                        {step.logs.slice(0, 3).map((log) => <div key={log}>{log}</div>)}
                      </div>
                    ) : null}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="flex items-center gap-2 text-adc-muted">
                      <Clock3 className="h-4 w-4" />
                      {step.time || "-"}
                    </div>
                    <div className="mt-2 font-semibold text-adc-text">{step.duration || "-"}</div>
                    <div className="mt-2 text-xs text-adc-muted">order {step.orderIndex ?? index + 1}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}

function Metric({ title, value, tone = "slate" }: { title: string; value: number; tone?: "slate" | "green" | "blue" | "red" }) {
  const toneClass = {
    slate: "text-adc-text",
    green: "text-emerald-600",
    blue: "text-blue-600",
    red: "text-red-600",
  }[tone];
  return (
    <Card className="p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-adc-muted">{title}</div>
      <div className={cn("mt-2 text-2xl font-bold", toneClass)}>{value}</div>
    </Card>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone = /失败|error/i.test(status) ? "red" : /运行|running/i.test(status) ? "blue" : /完成|completed/i.test(status) ? "green" : "slate";
  const Icon = tone === "red" ? XCircle : tone === "blue" ? PlayCircle : tone === "green" ? CheckCircle2 : Clock3;
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold",
      tone === "red" && "border-red-100 bg-red-50 text-red-700",
      tone === "blue" && "border-blue-100 bg-blue-50 text-blue-700",
      tone === "green" && "border-emerald-100 bg-emerald-50 text-emerald-700",
      tone === "slate" && "border-slate-200 bg-slate-50 text-slate-600",
    )}>
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}

function LoadingLine({ text }: { text: string }) {
  return <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-adc-muted"><Loader2 className="h-4 w-4 animate-spin" />{text}</div>;
}

function EmptyLine({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-adc-border bg-slate-50 p-6 text-center text-sm text-adc-muted">{text}</div>;
}
