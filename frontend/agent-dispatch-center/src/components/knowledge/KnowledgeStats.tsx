import { Bot, CloudUpload, FileText, Folder, type LucideIcon } from "#lucide";
import type { KnowledgeStat, KnowledgeStatIcon } from "../../data/mockKnowledge";
import { Card } from "../ui/Card";
import { cn } from "../ui/cn";

interface KnowledgeStatsProps {
  stats: KnowledgeStat[];
}

const statIcons: Record<KnowledgeStatIcon, LucideIcon> = {
  FileText,
  Folder,
  CloudUpload,
  Bot,
};

const toneClasses: Record<KnowledgeStat["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary",
  green: "bg-emerald-50 text-emerald-600",
  purple: "bg-violet-50 text-violet-600",
};

export function KnowledgeStats({ stats }: KnowledgeStatsProps) {
  return (
    <section className="grid gap-4 xl:grid-cols-4">
      {stats.map((item) => {
        const Icon = statIcons[item.icon];

        return (
          <Card key={item.title} className="rounded-[14px] p-5 hover:translate-y-0">
            <div className="flex items-center gap-4">
              <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", toneClasses[item.tone])}>
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-adc-muted">{item.title}</p>
                <p className="mt-1 text-2xl font-bold leading-none text-adc-text">{item.value}</p>
                <p className="mt-2 text-sm text-slate-500">{item.description}</p>
              </div>
            </div>
          </Card>
        );
      })}
    </section>
  );
}
