import { traceMetrics } from "../../data/mockTrace";
import { StatusBadge } from "./StatusBadge";
import { MetricCard } from "./MetricCard";

export function TraceHeader() {
  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(360px,0.78fr)_minmax(760px,1.22fr)]">
      <div className="flex min-h-[96px] flex-col justify-center">
        <div className="flex flex-wrap items-center gap-5">
          <h1 className="text-4xl font-bold tracking-tight text-adc-text">Run Trace</h1>
          <span className="text-2xl font-medium text-slate-700">运行监控 / 日志页</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-bold text-adc-text">Run #7f3c2a1e</span>
          <StatusBadge status="Running" />
          <span className="text-adc-muted">Started 10:21:03</span>
          <span className="text-adc-muted">Elapsed 00:03:12</span>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-5">
        {traceMetrics.map((metric) => (
          <MetricCard key={metric.title} metric={metric} />
        ))}
      </div>
    </section>
  );
}
