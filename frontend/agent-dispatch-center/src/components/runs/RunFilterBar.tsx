import { Calendar, Filter, Search } from "#lucide";
import type { RunFilterOptions, RunStatus } from "../../data/mockRuns";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

interface RunFilterBarProps {
  options: RunFilterOptions;
  searchValue: string;
  workflowValue: string;
  statusValue: RunStatus | "全部状态";
  agentValue: string;
  dateRange: string;
  onSearchChange: (value: string) => void;
  onWorkflowChange: (value: string) => void;
  onStatusChange: (value: RunStatus | "全部状态") => void;
  onAgentChange: (value: string) => void;
  onDateRangeChange: (value: string) => void;
}

export function RunFilterBar({
  options,
  searchValue,
  workflowValue,
  statusValue,
  agentValue,
  dateRange,
  onSearchChange,
  onWorkflowChange,
  onStatusChange,
  onAgentChange,
  onDateRangeChange,
}: RunFilterBarProps) {
  return (
    <div className="grid gap-2 rounded-b-2xl bg-white pb-4 pt-4 xl:grid-cols-[minmax(260px,1fr)_150px_130px] 2xl:grid-cols-[minmax(200px,1fr)_132px_112px_118px_180px_84px]">
      <Input
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="搜索任务名称、工作流或 Agent..."
        leadingIcon={<Search className="h-4 w-4" />}
        className="bg-white"
      />
      <Select options={options.workflows} value={workflowValue} onChange={(event) => onWorkflowChange(event.target.value)} />
      <Select
        options={options.statuses}
        value={statusValue}
        onChange={(event) => onStatusChange(event.target.value as RunStatus | "全部状态")}
      />
      <Select options={options.agents} value={agentValue} onChange={(event) => onAgentChange(event.target.value)} />
      <Input
        value={dateRange}
        onChange={(event) => onDateRangeChange(event.target.value)}
        placeholder="开始日期  -  结束日期"
        leadingIcon={<Calendar className="h-4 w-4" />}
        className="pl-10"
      />
      <Button variant="secondary" className="whitespace-nowrap px-2">
        <Filter className="h-4 w-4" />
        筛选
      </Button>
    </div>
  );
}
