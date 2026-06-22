import { ChevronDown, Edit3, Eye, MoreHorizontal, RotateCcw, Save, Undo2 } from "#lucide";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export function WorkflowHeader({
  name,
  description,
  status,
  isSaving,
  onSave,
}: {
  name: string;
  description: string;
  status: string;
  isSaving: boolean;
  onSave: () => void;
}) {
  return (
    <section className="rounded-2xl border border-adc-border bg-white px-5 py-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-adc-primary">
            Orchestration Canvas <span className="font-medium text-adc-muted">/ 调度编排画布</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-adc-text">{name || "未命名工作流"}</h1>
            <button type="button" className="rounded-lg p-1.5 text-adc-muted hover:bg-adc-soft hover:text-adc-primary" aria-label="编辑标题">
              <Edit3 className="h-4 w-4" />
            </button>
            <Badge tone="green" className="gap-1.5 px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {status || "draft"}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-adc-muted">{description || "暂无工作流说明"}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" className="h-9 w-9 rounded-lg px-0" aria-label="撤销">
            <Undo2 className="h-5 w-5 text-slate-600" />
          </Button>
          <Button variant="secondary" className="h-9 w-9 rounded-lg px-0" aria-label="重做">
            <RotateCcw className="h-5 w-5 text-slate-600" />
          </Button>
          <Button variant="secondary" className="h-9 rounded-lg" onClick={onSave} disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? "Saving" : "Save"}
          </Button>
          <Button variant="primary" className="h-9 rounded-lg">
            Publish
          </Button>
          <Button variant="secondary" className="h-9 rounded-lg">
            Version <span className="font-semibold">v1.2</span>
            <ChevronDown className="h-4 w-4" />
          </Button>
          <Button variant="secondary" className="h-9 rounded-lg">
            <Eye className="h-4 w-4" />
            Preview
          </Button>
          <Button variant="secondary" className="h-9 w-9 rounded-lg px-0" aria-label="更多">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
