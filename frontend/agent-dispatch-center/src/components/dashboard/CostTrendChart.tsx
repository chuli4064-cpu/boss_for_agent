import { ChevronRight } from "#lucide";
import type { DashboardTrend } from "../../data/dashboardModel";
import { Card } from "../ui/Card";

function getLinePoints(values: number[], width: number, height: number) {
  const max = Math.max(...values, 1);
  return values
    .map((value, index) => {
      const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
      const y = height - (value / max) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function axisLabels(values: number[]) {
  const max = Math.max(...values, 1);
  return [max, Math.round(max * 0.67), Math.round(max * 0.33), 0];
}

interface CostTrendChartProps {
  trend: DashboardTrend;
}

export function CostTrendChart({ trend }: CostTrendChartProps) {
  const width = 360;
  const height = 126;
  const points = getLinePoints(trend.values, width, height);
  const labels = axisLabels(trend.values);

  return (
    <Card
      className="min-h-[252px]"
      title={trend.title}
      action={
        <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-adc-primary hover:text-adc-primary2">
          查看详情 <ChevronRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="px-5 py-4">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-sm text-adc-muted">{trend.label}</p>
            <p className="mt-1 text-3xl font-bold text-adc-text">{trend.total}</p>
          </div>
          <p className="text-sm font-semibold text-adc-primary">{trend.change}</p>
        </div>

        <div className="grid grid-cols-[40px_1fr] gap-3">
          <div className="flex h-[150px] flex-col justify-between py-1 text-xs text-slate-500">
            {labels.map((label, index) => (
              <span key={`${label}-${index}`}>{label}</span>
            ))}
          </div>
          <div>
            <svg viewBox={`0 0 ${width} ${height}`} className="h-[126px] w-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="costArea" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#1677FF" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#1677FF" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0, 42, 84, 126].map((y) => (
                <line key={y} x1="0" y1={y} x2={width} y2={y} stroke="#E5EAF2" strokeWidth="1" />
              ))}
              {trend.values.map((_, index) => {
                const x = trend.values.length === 1 ? width / 2 : (index / (trend.values.length - 1)) * width;
                return <line key={index} x1={x} y1="0" x2={x} y2={height} stroke="#EEF2F7" strokeWidth="1" />;
              })}
              <polygon points={`0,${height} ${points} ${width},${height}`} fill="url(#costArea)" />
              <polyline points={points} fill="none" stroke="#1677FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="mt-2 grid grid-cols-7 text-center text-xs text-slate-500">
              {trend.dates.map((date) => (
                <span key={date}>{date}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
