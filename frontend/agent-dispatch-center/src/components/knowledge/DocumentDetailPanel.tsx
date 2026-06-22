import { Bot, ChevronRight, Download, Eye, FolderInput, Pencil, RefreshCw, Tag, Users } from "#lucide";
import type { KnowledgeDocument } from "../../data/mockKnowledge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { FileTypeIcon } from "../ui/FileTypeIcon";
import { StatusBadge } from "./StatusBadge";

interface DocumentDetailPanelProps {
  document: KnowledgeDocument;
  onPreview: (document: KnowledgeDocument) => void;
  onDownload: (document: KnowledgeDocument) => void;
}

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div>
      <dt className="text-xs font-semibold text-adc-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-adc-text">{value}</dd>
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  actionIcon?: boolean;
}

function SectionHeader({ title, actionLabel, actionIcon }: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-sm font-bold text-adc-text">{title}</h3>
      {actionLabel ? (
        <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-adc-primary hover:text-adc-primary2">
          {actionIcon ? <Pencil className="h-3.5 w-3.5" /> : null}
          {actionLabel}
          {!actionIcon ? <ChevronRight className="h-3.5 w-3.5" /> : null}
        </button>
      ) : null}
    </div>
  );
}

export function DocumentDetailPanel({ document, onPreview, onDownload }: DocumentDetailPanelProps) {
  return (
    <Card className="rounded-[14px] p-4 hover:translate-y-0">
      <div className="flex items-center gap-4 border-b border-adc-border pb-4">
        <FileTypeIcon type={document.type} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="truncate text-lg font-bold text-adc-text">{document.name}</h2>
            <StatusBadge status={document.status} />
          </div>
        </div>
      </div>

      <section className="border-b border-adc-border py-4">
        <SectionHeader title="基本信息" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
          <InfoRow label="类型" value={document.type} />
          <InfoRow label="上传人" value={document.uploader} />
          <InfoRow label="所属分类" value={document.category} />
          <InfoRow label="上传时间" value={document.uploadedAt} />
          <InfoRow label="文件大小" value={document.size} />
          <InfoRow label="最近更新" value={document.lastUpdatedAt} />
        </dl>
      </section>

      <section className="border-b border-adc-border py-4">
        <SectionHeader title="权限信息" actionLabel="查看全部" />
        <div className="flex flex-wrap gap-2">
          {document.permissions.map((permission) => (
            <span key={permission} className="inline-flex items-center gap-1.5 rounded-md border border-blue-100 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700">
              <Users className="h-3.5 w-3.5 text-adc-primary" />
              {permission}
            </span>
          ))}
        </div>
      </section>

      <section className="border-b border-adc-border py-4">
        <SectionHeader title="Agent 引用" actionLabel="查看全部" />
        <div className="flex flex-wrap gap-2">
          {document.agents.map((agent) => (
            <span key={agent} className="inline-flex items-center gap-1.5 rounded-md border border-adc-border bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
              <Bot className="h-3.5 w-3.5 text-adc-primary" />
              {agent}
            </span>
          ))}
        </div>
      </section>

      <section className="border-b border-adc-border py-4">
        <SectionHeader title="文件标签" actionLabel="编辑" actionIcon />
        <div className="flex flex-wrap gap-2">
          {document.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1.5 rounded-md border border-adc-border bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
              <Tag className="h-3.5 w-3.5" />
              {tag}
            </span>
          ))}
        </div>
      </section>

      <section className="py-4">
        <SectionHeader title="文件摘要" />
        <p className="rounded-lg border border-adc-border bg-white px-3 py-3 text-sm leading-6 text-slate-700">{document.summary}</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="primary" className="h-9 rounded-lg" onClick={() => onPreview(document)}>
          <Eye className="h-4 w-4" />
          预览文件
        </Button>
        <Button variant="secondary" className="h-9 rounded-lg border-adc-primary text-adc-primary hover:bg-blue-50" onClick={() => onDownload(document)}>
          <Download className="h-4 w-4" />
          下载文件
        </Button>
        <Button variant="secondary" className="h-9 rounded-lg text-slate-600 hover:text-adc-primary">
          <RefreshCw className="h-4 w-4" />
          重新索引
        </Button>
        <Button variant="secondary" className="h-9 rounded-lg text-slate-600 hover:text-adc-primary">
          <FolderInput className="h-4 w-4" />
          移动分类
        </Button>
      </div>
    </Card>
  );
}
