import { ChevronRight } from "#lucide";
import type { ResourceItem } from "../../data/mockDashboard";
import { Card } from "../ui/Card";
import { Sparkline } from "./Sparkline";

interface ResourceUsageCardProps {
  items: ResourceItem[];
}

export function ResourceUsageCard({ items }: ResourceUsageCardProps) {
  return (
    <Card
      className="min-h-[252px]"
      title="平台运行概况"
      action={
        <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-adc-primary hover:text-adc-primary2">
          查看详情 <ChevronRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="space-y-5 px-5 py-4">
        {items.map((item) => (
          <div key={item.label} className="grid grid-cols-[128px_1fr] items-center gap-4">
            <div>
              <p className="text-sm text-adc-muted">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-adc-text">{item.value}</p>
            </div>
            <div className="h-11">
              <Sparkline values={item.values} tone={item.tone} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
