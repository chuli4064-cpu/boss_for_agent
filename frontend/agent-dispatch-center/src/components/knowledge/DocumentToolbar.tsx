import { ChevronDown, Search } from "#lucide";
import type { KnowledgeFileType } from "../../data/mockKnowledge";
import { Input } from "../ui/Input";

interface DocumentToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  typeFilter: KnowledgeFileType | "全部类型";
  onTypeFilterChange: (value: KnowledgeFileType | "全部类型") => void;
  sortValue: string;
  onSortChange: (value: string) => void;
}

const fileTypeOptions: Array<KnowledgeFileType | "全部类型"> = ["全部类型", "PDF", "Word", "Excel", "PPT"];

export function DocumentToolbar({
  searchValue,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  sortValue,
  onSortChange,
}: DocumentToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <Input
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        leadingIcon={<Search className="h-4 w-4" />}
        placeholder="搜索文件名、标签或上传人..."
        className="h-9 w-[300px] rounded-lg bg-white text-xs"
        aria-label="搜索文件"
      />
      <div className="relative">
        <select
          value={typeFilter}
          onChange={(event) => onTypeFilterChange(event.target.value as KnowledgeFileType | "全部类型")}
          className="h-9 w-[116px] appearance-none rounded-lg border border-adc-border bg-white pl-3 pr-8 text-xs font-semibold text-slate-700 transition hover:border-blue-200 focus:border-adc-primary"
          aria-label="文件类型筛选"
        >
          {fileTypeOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      <div className="relative">
        <select
          value={sortValue}
          onChange={(event) => onSortChange(event.target.value)}
          className="h-9 w-[116px] appearance-none rounded-lg border border-adc-border bg-white pl-3 pr-8 text-xs font-semibold text-slate-700 transition hover:border-blue-200 focus:border-adc-primary"
          aria-label="排序"
        >
          <option value="最近更新">最近更新</option>
          <option value="文件名">文件名</option>
          <option value="大小">大小</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}
