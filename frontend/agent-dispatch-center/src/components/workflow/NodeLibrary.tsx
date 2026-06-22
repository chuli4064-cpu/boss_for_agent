import { ChevronDown, Filter, Search } from "#lucide";
import { workflowLibraryNodes } from "../../data/mockWorkflow";
import type { WorkflowLibraryNode } from "../../data/mockWorkflow";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { cn } from "../ui/cn";

const groupLabels: Record<WorkflowLibraryNode["group"], string> = {
  Agents: "智能体节点",
  Tools: "工具节点",
  System: "系统节点",
};

const toneClasses: Record<WorkflowLibraryNode["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  teal: "bg-teal-50 text-teal-600 ring-teal-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  orange: "bg-orange-50 text-orange-500 ring-orange-100",
  slate: "bg-slate-50 text-slate-600 ring-slate-100",
};

export function NodeLibrary() {
  const groups: WorkflowLibraryNode["group"][] = ["Agents", "Tools", "System"];

  return (
    <Card className="flex h-[620px] flex-col overflow-hidden rounded-xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="border-b border-adc-border p-4">
        <h2 className="text-base font-semibold text-adc-text">Node Library</h2>
        <div className="mt-3 flex gap-2">
          <Input placeholder="Search nodes..." leadingIcon={<Search className="h-4 w-4" />} className="rounded-lg" />
          <button type="button" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-adc-border text-adc-muted hover:border-adc-primary hover:text-adc-primary">
            <Filter className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="adc-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
        {groups.map((group) => (
          <div key={group}>
            <div className="mb-2 flex items-center gap-1 text-xs font-semibold text-adc-primary">
              <ChevronDown className="h-3.5 w-3.5" />
              {group} <span className="font-normal text-adc-muted">{groupLabels[group]}</span>
            </div>
            <div className="space-y-2">
              {workflowLibraryNodes
                .filter((node) => node.group === group)
                .map((node) => {
                  const Icon = node.icon;
                  const HandleIcon = workflowLibraryNodes.length ? undefined : undefined;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className="flex w-full items-center gap-3 rounded-xl border border-adc-border bg-white p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm"
                    >
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1", toneClasses[node.tone])}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-adc-text">{node.name}</span>
                        <span className="block truncate text-xs text-adc-muted">{node.subtitle}</span>
                      </span>
                      <span className="grid h-5 w-5 place-items-center text-slate-400">
                        <span className="text-lg leading-none">⋮</span>
                      </span>
                      {HandleIcon ? null : null}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}

        <div className="rounded-xl border border-dashed border-blue-300 bg-blue-50/50 px-3 py-3 text-center text-xs font-semibold text-blue-700">
          Drag nodes to canvas
          <div className="mt-0.5 font-normal text-adc-muted">拖拽节点到画布</div>
        </div>
      </div>
    </Card>
  );
}
