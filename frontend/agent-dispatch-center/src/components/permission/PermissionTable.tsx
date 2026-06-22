import { Check, Minus, MoreHorizontal } from "#lucide";
import type { PermissionItemDto } from "../../types";
import { Badge } from "../ui/Badge";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

interface PermissionTableProps {
  rows: PermissionItemDto[];
  onTogglePermission: (permissionId: string) => void;
}

const typeTone: Record<PermissionItemDto["type"], "green" | "blue" | "purple"> = {
  菜单权限: "green",
  操作权限: "blue",
  数据权限: "purple",
};

export function PermissionTable({ rows, onTogglePermission }: PermissionTableProps) {
  return (
    <section className="min-w-0 bg-white">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div>
          <h3 className="text-base font-bold text-adc-text">权限项</h3>
          <p className="mt-1 text-xs text-adc-muted">共 {rows.length} 项权限</p>
        </div>
        <button type="button" className="rounded-lg border border-adc-border px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-adc-primary hover:text-adc-primary">
          批量配置
        </button>
      </div>
      <div className="adc-scrollbar overflow-auto">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-adc-muted">
            <tr>
              <th className="w-10 px-3 py-3">
                <span className="flex h-4 w-4 items-center justify-center rounded border border-blue-300 bg-blue-50 text-adc-primary">
                  <Check className="h-3 w-3" />
                </span>
              </th>
              <th className="w-[31%] px-3 py-3">权限名称</th>
              <th className="w-[24%] px-3 py-3">权限标识</th>
              <th className="w-[16%] px-3 py-3">权限类型</th>
              <th className="w-[14%] px-3 py-3">状态</th>
              <th className="w-12 px-3 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-adc-border">
            {rows.map((row) => (
              <tr key={row.id} className="transition hover:bg-blue-50/40">
                <td className="px-3 py-4">
                  <button
                    type="button"
                    onClick={() => onTogglePermission(row.id)}
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded border transition",
                      row.status === "enabled" ? "border-adc-primary bg-adc-primary text-white" : "border-slate-300 bg-white text-transparent hover:border-adc-primary",
                    )}
                    aria-label={`${row.name} 开关`}
                  >
                    <Check className="h-3 w-3" />
                  </button>
                </td>
                <td className="px-3 py-4">
                  <div className="truncate font-semibold text-adc-text">{row.name}</div>
                  <div className="mt-1 truncate text-xs text-adc-muted">{row.description}</div>
                </td>
                <td className="truncate px-3 py-4 font-mono text-xs text-slate-700" title={row.code}>{row.code}</td>
                <td className="px-3 py-4">
                  <Badge tone={typeTone[row.type]}>{row.type}</Badge>
                </td>
                <td className="px-3 py-4">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-4 text-right">
                  <button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-adc-muted hover:bg-slate-50 hover:text-adc-primary">
                    {row.status === "enabled" ? <Minus className="h-4 w-4" /> : <MoreHorizontal className="h-4 w-4" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
