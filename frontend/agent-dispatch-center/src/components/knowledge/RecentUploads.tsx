import { ChevronRight } from "#lucide";
import type { RecentUpload } from "../../data/mockKnowledge";
import { Card } from "../ui/Card";
import { FileTypeIcon } from "../ui/FileTypeIcon";

interface RecentUploadsProps {
  uploads: RecentUpload[];
}

export function RecentUploads({ uploads }: RecentUploadsProps) {
  return (
    <Card className="rounded-[14px] p-4 hover:translate-y-0">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-adc-text">最近上传</h2>
        <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-adc-primary hover:text-adc-primary2">
          查看全部
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="grid gap-3 xl:grid-cols-3">
        {uploads.map((upload) => (
          <button
            key={upload.id}
            type="button"
            className="flex min-w-0 items-center gap-3 rounded-xl border border-adc-border bg-white p-3 text-left transition hover:border-blue-200 hover:shadow-soft"
          >
            <FileTypeIcon type={upload.type} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-adc-text">{upload.name}</span>
              <span className="mt-1 block truncate text-xs text-adc-muted">
                {upload.category} · {upload.uploader}
              </span>
            </span>
            <span className="shrink-0 text-right text-xs text-slate-500">
              <span className="block">{upload.time}</span>
              <span className="mt-2 block">{upload.size}</span>
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
