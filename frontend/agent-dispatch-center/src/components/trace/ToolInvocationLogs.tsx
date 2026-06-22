import { toolInvocations } from "../../data/mockTrace";
import { Card } from "../ui/Card";
import { StatusBadge, statusDotClass } from "./StatusBadge";

export function ToolInvocationLogs() {
  return (
    <Card
      className="overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft"
      title={
        <span>
          Tool Invocation Logs <span className="font-normal text-adc-muted">工具调用日志</span>
        </span>
      }
      action={<button type="button" className="text-sm font-semibold text-adc-primary hover:text-adc-primary2">View All</button>}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-adc-muted">
            <tr>
              {["Time 时间", "Tool 工具", "Agent", "Status", "Duration", "Tokens", "Cost (USD)"].map((head) => (
                <th key={head} className="px-5 py-3 font-semibold">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-adc-border">
            {toolInvocations.map((log) => (
              <tr key={`${log.time}-${log.tool}`} className="transition hover:bg-blue-50/40">
                <td className="px-5 py-3 text-slate-600">{log.time}</td>
                <td className="px-5 py-3 font-semibold text-slate-700">{log.tool}</td>
                <td className="px-5 py-3 text-slate-600">{log.agent}</td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${statusDotClass(log.status)}`} />
                    <StatusBadge status={log.status} />
                  </span>
                </td>
                <td className="px-5 py-3 text-slate-600">{log.duration}</td>
                <td className="px-5 py-3 text-slate-600">{log.tokens}</td>
                <td className="px-5 py-3 text-slate-600">{log.cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
