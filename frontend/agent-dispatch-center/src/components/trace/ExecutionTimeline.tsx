import { ExternalLink, ToggleRight } from "#lucide";
import { timelineSteps } from "../../data/mockTrace";
import { Card } from "../ui/Card";
import { TimelineStep } from "./TimelineStep";

export function ExecutionTimeline() {
  return (
    <Card className="h-[610px] overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <h2 className="text-base font-bold text-adc-text">
          Execution Timeline <span className="font-normal text-adc-muted">执行时间线</span>
        </h2>
        <div className="flex items-center gap-4 text-sm text-adc-muted">
          <span>Auto-refresh</span>
          <ToggleRight className="h-6 w-6 fill-adc-primary text-adc-primary" />
          <button type="button" className="font-semibold text-slate-600 hover:text-adc-primary">
            Expand All
          </button>
          <ExternalLink className="h-4 w-4" />
        </div>
      </div>
      <div className="adc-scrollbar h-[548px] overflow-y-auto p-5">
        <div className="relative space-y-4">
          <div className="absolute left-[123px] top-9 h-[460px] w-px bg-adc-border" />
          {timelineSteps.map((step) => (
            <TimelineStep key={step.id} step={step} />
          ))}
        </div>
      </div>
    </Card>
  );
}
