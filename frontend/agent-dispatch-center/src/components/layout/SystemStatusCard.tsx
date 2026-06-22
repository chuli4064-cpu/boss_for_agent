import { ShieldCheck } from "#lucide";
import { useEffect, useState } from "react";
import { getDashboardSummary } from "../../api/dashboardApi";
import { ENABLE_MOCK_FALLBACK } from "../../api/client";
import type { DashboardSystemStatusDto } from "../../types";
import { Progress } from "../ui/Progress";

const fallbackStatus: DashboardSystemStatusDto = {
  title: "MVP 服务状态",
  status: "fallback",
  sites: { label: "API", value: "后端不可用", percent: "0%", progress: 0 },
  runs: { label: "Runs", value: "mock fallback", percent: "0%", progress: 0 },
};

export function SystemStatusCard() {
  const [systemStatus, setSystemStatus] = useState<DashboardSystemStatusDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getDashboardSummary()
      .then((summary) => {
        if (!cancelled) {
          setSystemStatus(summary.system_status);
          setIsFallback(false);
        }
      })
      .catch(() => {
        if (!cancelled && ENABLE_MOCK_FALLBACK) {
          setSystemStatus(fallbackStatus);
          setIsFallback(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentStatus = systemStatus ?? fallbackStatus;
  const statusText = isLoading ? "loading" : isFallback ? "fallback" : currentStatus.status;
  const items = [currentStatus.sites, currentStatus.runs];

  return (
    <div className="rounded-2xl border border-adc-border bg-white p-4 shadow-soft">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-adc-text">{currentStatus.title}</p>
          <p className="mt-1 text-sm font-medium text-emerald-600">{statusText}</p>
        </div>
      </div>

      {items.map((item) => (
        <div key={item.label} className="mb-4 last:mb-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-adc-muted">{item.label}</span>
            <span className="text-slate-500">{item.percent}</span>
          </div>
          <div className="mb-2 text-sm font-semibold text-adc-text">{item.value}</div>
          <Progress value={item.progress} />
        </div>
      ))}

      <button type="button" className="mt-1 w-full rounded-lg py-2 text-sm font-medium text-adc-primary hover:bg-adc-soft">
        查看系统状态
      </button>
    </div>
  );
}
