import { ChevronRight } from "#lucide";
import type { DashboardStatus, RunningTask } from "../../data/mockDashboard";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { Progress } from "../ui/Progress";
import { cn } from "../ui/cn";

const statusLabel: Record<DashboardStatus, string> = {
  running: "运行中",
  waiting: "等待中",
  paused: "已暂停",
  success: "成功",
  error: "失败",
  online: "在线",
  idle: "空闲",
  offline: "离线",
};

const statusTone: Record<DashboardStatus, string> = {
  running: "text-adc-primary",
  waiting: "text-amber-500",
  paused: "text-slate-500",
  success: "text-emerald-600",
  error: "text-red-500",
  online: "text-emerald-600",
  idle: "text-slate-500",
  offline: "text-red-500",
};

const iconToneClasses: Record<RunningTask["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary",
  orange: "bg-orange-50 text-orange-500",
  green: "bg-emerald-50 text-emerald-600",
  purple: "bg-violet-50 text-violet-600",
  slate: "bg-slate-100 text-slate-500",
};

interface RunningTaskListProps {
  tasks: RunningTask[];
}

export function RunningTaskList({ tasks }: RunningTaskListProps) {
  return (
    <Card
      className="min-h-[326px]"
      title="运行中的任务"
      action={
        <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-adc-primary hover:text-adc-primary2">
          查看全部 <ChevronRight className="h-4 w-4" />
        </button>
      }
    >
      <div className="divide-y divide-adc-border px-5">
        {tasks.length === 0 ? (
          <div className="py-10 text-center text-sm text-adc-muted">暂无待执行任务</div>
        ) : null}
        {tasks.map((task) => {
          const Icon = task.icon;
          const progressTone = task.status === "waiting" ? "orange" : task.status === "paused" ? "slate" : task.tone;

          return (
            <div key={task.title} className="py-3">
              <div className="grid grid-cols-[minmax(0,1fr)_74px] items-center gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", iconToneClasses[task.tone])}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-adc-text">{task.title}</p>
                    <div className="mt-1 flex min-w-0 flex-wrap gap-1.5">
                      {task.tags.map((tag) => (
                        <Badge key={tag} tone={tag === "高优先级" ? "red" : "slate"} className="px-1.5">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className={cn("text-sm font-semibold", statusTone[task.status])}>{statusLabel[task.status]}</p>
                  <p className="mt-1 text-sm text-adc-text">{task.progress ? `${task.progress}%` : ""}</p>
                </div>
              </div>
              <Progress value={task.progress} tone={progressTone} className="mt-2 ml-12 mr-[86px]" />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
