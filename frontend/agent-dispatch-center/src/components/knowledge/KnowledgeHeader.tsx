import { FolderPlus, Upload } from "#lucide";
import { Button } from "../ui/Button";

interface KnowledgeHeaderProps {
  onCreateFolder: () => void;
  onUploadFile: () => void;
}

export function KnowledgeHeader({ onCreateFolder, onUploadFile }: KnowledgeHeaderProps) {
  return (
    <section className="flex items-start justify-between gap-6">
      <div>
        <div className="flex items-end gap-3">
          <h1 className="text-[30px] font-bold leading-tight tracking-normal text-adc-text">Knowledge Center</h1>
          <span className="pb-1 text-lg font-semibold text-slate-600">知识中心</span>
        </div>
        <p className="mt-2 text-[15px] text-adc-muted">统一存放企业资料、项目文档、制度文件与知识材料</p>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="secondary" className="h-10 rounded-lg border-adc-primary px-5 font-semibold text-adc-primary hover:bg-blue-50" onClick={onCreateFolder}>
          <FolderPlus className="h-4 w-4" />
          新建文件夹
        </Button>
        <Button variant="primary" className="h-10 rounded-lg px-6 font-semibold shadow-sm" onClick={onUploadFile}>
          <Upload className="h-4 w-4" />
          上传文件
        </Button>
      </div>
    </section>
  );
}
