import { BriefcaseBusiness, Code2, Crown, Eye, Megaphone, MoreVertical, ScrollText, Search, Settings, UserRound } from "#lucide";
import type { LucideIcon } from "#lucide";
import type { PermissionRoleDto } from "../../types";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

interface RoleListPanelProps {
  roles: PermissionRoleDto[];
  selectedRoleId: string;
  onSelectRole: (roleId: string) => void;
}

const toneClasses: Record<PermissionRoleDto["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  orange: "bg-orange-50 text-orange-500 ring-orange-100",
  slate: "bg-slate-50 text-slate-600 ring-slate-100",
};

const iconMap: Record<string, LucideIcon> = {
  Crown,
  Settings,
  Code2,
  BriefcaseBusiness,
  Megaphone,
  UserRound,
  Eye,
  ScrollText,
};

export function RoleListPanel({ roles, selectedRoleId, onSelectRole }: RoleListPanelProps) {
  return (
    <Card className="h-[720px] overflow-hidden rounded-2xl shadow-soft hover:translate-y-0 hover:shadow-soft">
      <div className="border-b border-adc-border p-4">
        <h2 className="text-base font-bold text-adc-text">角色列表</h2>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_112px] gap-2">
          <Input placeholder="搜索角色名称..." leadingIcon={<Search className="h-4 w-4" />} className="rounded-xl" />
          <select className="h-10 rounded-xl border border-adc-border bg-white px-3 text-sm text-slate-700 hover:border-blue-200">
            <option>全部状态</option>
            <option>启用</option>
            <option>禁用</option>
          </select>
        </div>
      </div>

      <div className="adc-scrollbar h-[596px] space-y-2 overflow-y-auto p-3">
        {roles.map((role) => {
          const Icon = iconMap[role.icon] ?? UserRound;
          const selected = role.id === selectedRoleId;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => onSelectRole(role.id)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm",
                selected ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-100" : "border-transparent bg-white",
              )}
            >
              <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1", toneClasses[role.tone])}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-adc-text">{role.name}</span>
                  <StatusBadge status={role.status} />
                </span>
                <span className="mt-1 block truncate text-xs text-adc-muted">{role.description}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                  <UserRound className="h-3.5 w-3.5" />
                  {role.members}
                </span>
              </span>
              <MoreVertical className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-adc-primary" />
            </button>
          );
        })}
      </div>
    </Card>
  );
}
