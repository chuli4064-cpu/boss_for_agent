import { Card } from "../ui/Card";
import { cn } from "../ui/cn";

export function EventLogPanel({ logs }: { logs: Array<{ time: string; text: string; status: "Running" | "Completed" }> }) {
  return (
    <Card
      className="min-w-0 rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft"
      title="事件日志"
      action={<button type="button" className="text-xs font-semibold text-adc-primary hover:text-adc-primary2">查看全部</button>}
    >
      <div className="space-y-3 p-4">
        {logs.map((log, index) => (
          <div key={`${log.time}-${log.text}`} className="flex gap-3 text-sm">
            <div className="flex flex-col items-center">
              <span className={cn("mt-1 h-2 w-2 rounded-full", log.status === "Running" ? "bg-adc-primary" : "bg-emerald-500")} />
              {index < logs.length - 1 ? <span className="mt-1 h-7 w-px bg-adc-border" /> : null}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-[64px_1fr] gap-3">
              <span className="text-adc-muted">{log.time}</span>
              <span className={log.status === "Running" ? "font-semibold text-adc-primary" : "text-slate-700"}>{log.text}</span>
            </div>
          </div>
        ))}
        {logs.length === 0 ? <div className="text-sm text-adc-muted">暂无工作流事件</div> : null}
      </div>
    </Card>
  );
}
