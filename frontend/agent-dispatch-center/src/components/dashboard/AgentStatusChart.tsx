import { ChevronRight } from "#lucide";
import type { AgentStatus } from "../../data/mockDashboard";
import { Card } from "../ui/Card";

interface AgentStatusChartProps {
  statuses: AgentStatus[];
}

export function AgentStatusChart({ statuses }: AgentStatusChartProps) {
  const total = statuses.reduce((sum, item) => sum + item.count, 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <Card
      className="min-h-[326px]"
      title="智能体运行状态"
      action={
        <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-adc-primary hover:text-adc-primary2">
          查看全部 <ChevronRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="flex h-[270px] items-center justify-center gap-8 px-6">
        <div className="relative h-44 w-44 shrink-0">
          <svg viewBox="0 0 160 160" className="h-full w-full">
            <circle cx="80" cy="80" r={radius} fill="none" stroke="#EEF2F7" strokeWidth="22" />
            {total > 0 ? statuses.map((item) => {
              const dash = (item.count / total) * circumference;
              const circle = (
                <circle
                  key={item.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="22"
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 80 80)"
                />
              );
              offset += dash;
              return circle;
            }) : null}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-adc-text">{total}</span>
            <span className="mt-1 text-sm text-adc-muted">总数</span>
          </div>
        </div>

        <div className="min-w-[168px] space-y-4">
          {statuses.map((item) => (
            <div key={item.label} className="grid grid-cols-[18px_1fr_36px_48px] items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="font-medium text-adc-text">{item.label}</span>
              <span className="text-right font-semibold text-adc-text">{item.count}</span>
              <span className="text-right text-adc-muted">{item.percent}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
