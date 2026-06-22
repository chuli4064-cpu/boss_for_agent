import { MoreHorizontal } from "#lucide";
import type { KnowledgeDocument, KnowledgeFileType } from "../../data/mockKnowledge";
import { Card } from "../ui/Card";
import { FileTypeIcon } from "../ui/FileTypeIcon";
import { cn } from "../ui/cn";
import { DocumentToolbar } from "./DocumentToolbar";
import { StatusBadge } from "./StatusBadge";

interface DocumentTableProps {
  documents: KnowledgeDocument[];
  selectedDocumentId: string;
  onSelectDocument: (documentId: string) => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  typeFilter: KnowledgeFileType | "全部类型";
  onTypeFilterChange: (value: KnowledgeFileType | "全部类型") => void;
  sortValue: string;
  onSortChange: (value: string) => void;
}

const typeClasses: Record<KnowledgeFileType, string> = {
  PDF: "bg-red-50 text-red-600 ring-red-100",
  Word: "bg-blue-50 text-blue-600 ring-blue-100",
  Excel: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  PPT: "bg-orange-50 text-orange-600 ring-orange-100",
};

export function DocumentTable({
  documents,
  selectedDocumentId,
  onSelectDocument,
  searchValue,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  sortValue,
  onSortChange,
}: DocumentTableProps) {
  return (
    <Card className="overflow-hidden rounded-[14px] hover:translate-y-0">
      <div className="flex items-center justify-between gap-4 border-b border-adc-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-adc-text">企业资料</h2>
          <p className="mt-1 text-sm text-adc-muted">按分类管理企业内部文档资料</p>
        </div>
        <DocumentToolbar
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          typeFilter={typeFilter}
          onTypeFilterChange={onTypeFilterChange}
          sortValue={sortValue}
          onSortChange={onSortChange}
        />
      </div>

      <div className="adc-scrollbar overflow-x-auto px-4 pb-5 pt-3">
        <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-0 text-left">
          <thead>
            <tr className="text-xs font-semibold text-slate-500">
              <th className="h-9 w-[220px] px-3">文件名</th>
              <th className="h-9 w-[70px] px-3">类型</th>
              <th className="h-9 w-[86px] px-3">分类</th>
              <th className="h-9 w-[68px] px-3">大小</th>
              <th className="h-9 w-[76px] px-3">上传人</th>
              <th className="h-9 w-[92px] px-3">更新时间</th>
              <th className="h-9 w-[82px] px-3">状态</th>
              <th className="h-9 w-[48px] px-2 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((document) => {
              const selected = document.id === selectedDocumentId;

              return (
                <tr
                  key={document.id}
                  onClick={() => onSelectDocument(document.id)}
                  className={cn("group h-[52px] cursor-pointer text-sm text-slate-700 transition hover:bg-blue-50", selected ? "bg-blue-50" : "bg-white")}
                >
                  <td className={cn("border-t border-adc-border px-3", selected ? "first:rounded-l-lg" : "")}>
                    <div className="flex min-w-0 items-center gap-3">
                      <FileTypeIcon type={document.type} size="sm" />
                      <span className="truncate font-semibold text-adc-text">{document.name}</span>
                    </div>
                  </td>
                  <td className="border-t border-adc-border px-3">
                    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", typeClasses[document.type])}>
                      {document.type}
                    </span>
                  </td>
                  <td className="truncate border-t border-adc-border px-3">{document.category}</td>
                  <td className="truncate border-t border-adc-border px-3">{document.size}</td>
                  <td className="truncate border-t border-adc-border px-3">{document.uploader}</td>
                  <td className="truncate border-t border-adc-border px-3">{document.updatedAt}</td>
                  <td className="border-t border-adc-border px-3">
                    <StatusBadge status={document.status} />
                  </td>
                  <td className={cn("border-t border-adc-border px-2 text-center", selected ? "last:rounded-r-lg" : "")}>
                    <button
                      type="button"
                      onClick={(event) => event.stopPropagation()}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`${document.name} 更多操作`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {documents.length === 0 ? (
              <tr>
                <td colSpan={8} className="h-48 border-t border-adc-border text-center text-sm text-adc-muted">
                  没有找到匹配的企业资料
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
