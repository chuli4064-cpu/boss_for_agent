import { Download, Plus } from "#lucide";
import { Button } from "../ui/Button";

export function PermissionHeader() {
  return (
    <section className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-adc-text">权限管理</h1>
        <p className="mt-2 text-sm text-adc-muted">管理角色、成员和系统权限策略，确保系统安全可控</p>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" className="rounded-xl">
          <Download className="h-4 w-4" />
          导出权限报告
        </Button>
        <Button variant="primary" className="rounded-xl">
          <Plus className="h-4 w-4" />
          新建角色
        </Button>
      </div>
    </section>
  );
}
