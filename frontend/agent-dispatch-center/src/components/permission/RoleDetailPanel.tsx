import { BriefcaseBusiness, Code2, Crown, Eye, LockKeyhole, Megaphone, Search, ScrollText, Settings, ShieldCheck, UserCheck, UserRound } from "#lucide";
import type { LucideIcon } from "#lucide";
import { useMemo, useState } from "react";
import type { PermissionItemDto, PermissionRoleDto, PermissionRoleStatus, PermissionMemberDto } from "../../types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Tabs } from "../ui/Tabs";
import { cn } from "../ui/cn";
import { StatusBadge } from "./StatusBadge";

interface RoleDetailPanelProps {
  role: PermissionRoleDto;
  permissions: PermissionItemDto[];
  members: PermissionMemberDto[];
  onSetRoleStatus: (roleId: string, status: PermissionRoleStatus) => void;
}

const roleToneClasses: Record<PermissionRoleDto["tone"], string> = {
  blue: "bg-blue-50 text-adc-primary ring-blue-100",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  purple: "bg-violet-50 text-violet-600 ring-violet-100",
  orange: "bg-orange-50 text-orange-500 ring-orange-100",
  slate: "bg-slate-50 text-slate-600 ring-slate-100",
};

const roleIconMap: Record<string, LucideIcon> = {
  Crown,
  Settings,
  Code2,
  BriefcaseBusiness,
  Megaphone,
  UserRound,
  Eye,
  ScrollText,
};

const selectedPermissionIcons = [ShieldCheck, LockKeyhole, UserCheck, Settings, Code2];

export function RoleDetailPanel({ role, permissions, members, onSetRoleStatus }: RoleDetailPanelProps) {
  const [activeTab, setActiveTab] = useState("权限配置");
  const selectedPermissions = useMemo(() => permissions.filter((permission) => permission.status === "enabled").slice(0, 5), [permissions]);
  const RoleIcon = roleIconMap[role.icon] ?? UserRound;

  return (
    <aside className="h-[720px] overflow-hidden rounded-2xl border border-adc-border bg-white shadow-soft">
      <div className="border-b border-adc-border p-5">
        <div className="flex items-start gap-4">
          <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ring-1", roleToneClasses[role.tone])}>
            <RoleIcon className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-xl font-bold text-adc-text">{role.name}</h2>
              <StatusBadge status={role.status} />
            </div>
            <p className="mt-1 text-sm leading-6 text-adc-muted">{role.description}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <InfoItem label="创建时间" value={role.created_at.split(" ")[0]} />
          <InfoItem label="创建人" value={role.created_by} />
          <InfoItem label="成员数量" value={`${role.members}`} />
          <InfoItem label="权限数量" value={`${role.permission_count}`} />
        </div>
      </div>

      <div className="border-b border-adc-border px-4">
        <Tabs tabs={["权限配置", "成员列表", "角色设置"]} active={activeTab} onChange={setActiveTab} />
      </div>

      <div className="adc-scrollbar h-[calc(100%-235px)] overflow-y-auto p-5">
        {activeTab === "权限配置" ? <PermissionConfig role={role} permissions={selectedPermissions} onSetRoleStatus={onSetRoleStatus} /> : null}
        {activeTab === "成员列表" ? <MemberList members={members} /> : null}
        {activeTab === "角色设置" ? <RoleSettings role={role} onSetRoleStatus={onSetRoleStatus} /> : null}
      </div>
    </aside>
  );
}

function PermissionConfig({
  role,
  permissions,
  onSetRoleStatus,
}: {
  role: PermissionRoleDto;
  permissions: PermissionItemDto[];
  onSetRoleStatus: (roleId: string, status: PermissionRoleStatus) => void;
}) {
  const enabled = role.status === "enabled";

  return (
    <div>
      <div className="flex items-center justify-between rounded-xl border border-adc-border bg-slate-50 px-4 py-3">
        <div>
          <div className="text-sm font-bold text-adc-text">权限开关</div>
          <div className="mt-1 text-xs text-adc-muted">控制当前角色是否启用全部已选权限</div>
        </div>
        <button
          type="button"
          onClick={() => onSetRoleStatus(role.id, enabled ? "disabled" : "enabled")}
          className={cn("relative h-6 w-11 rounded-full transition", enabled ? "bg-adc-primary" : "bg-slate-300")}
          aria-label="权限开关"
        >
          <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition", enabled ? "left-6" : "left-1")} />
        </button>
      </div>

      <Input placeholder="搜索已选权限..." leadingIcon={<Search className="h-4 w-4" />} className="mt-4 rounded-xl" />

      <div className="mt-4 space-y-3">
        {permissions.map((permission, index) => {
          const Icon = selectedPermissionIcons[index % selectedPermissionIcons.length] ?? ShieldCheck;
          return (
            <div key={permission.id} className="flex items-center gap-3 rounded-xl border border-adc-border bg-white p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-adc-primary ring-1 ring-blue-100">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-adc-text">{permission.name}</span>
                <span className="block truncate font-mono text-xs text-adc-muted">{permission.code}</span>
              </span>
              <Badge tone={permission.type === "数据权限" ? "purple" : permission.type === "菜单权限" ? "green" : "blue"}>{permission.type}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MemberList({ members }: { members: PermissionMemberDto[] }) {
  if (!members.length) {
    return <div className="rounded-xl border border-dashed border-adc-border bg-slate-50 p-5 text-center text-sm text-adc-muted">当前角色暂无成员</div>;
  }

  return (
    <div className="space-y-3">
      {members.map((member) => (
        <div key={member.id} className="flex items-center gap-3 rounded-xl border border-adc-border bg-white p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-adc-primary to-adc-primary2 text-sm font-bold text-white">
            {member.name.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-adc-text">{member.name}</span>
            <span className="block truncate text-xs text-adc-muted">{member.email}</span>
            <span className="mt-1 block text-xs text-slate-500">加入时间：{member.joined_at}</span>
          </span>
          <StatusBadge status={member.status} />
        </div>
      ))}
    </div>
  );
}

function RoleSettings({
  role,
  onSetRoleStatus,
}: {
  role: PermissionRoleDto;
  onSetRoleStatus: (roleId: string, status: PermissionRoleStatus) => void;
}) {
  const enabled = role.status === "enabled";

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-sm font-semibold text-slate-700">角色名称</span>
        <Input value={role.name} readOnly className="mt-2 rounded-xl" />
      </label>
      <label className="block">
        <span className="text-sm font-semibold text-slate-700">描述</span>
        <textarea
          value={role.description}
          readOnly
          className="mt-2 h-24 w-full resize-none rounded-xl border border-adc-border bg-white p-3 text-sm text-adc-text"
        />
      </label>
      <div className="flex items-center justify-between rounded-xl border border-adc-border bg-slate-50 px-4 py-3">
        <span className="text-sm font-semibold text-adc-text">是否启用</span>
        <button
          type="button"
          onClick={() => onSetRoleStatus(role.id, enabled ? "disabled" : "enabled")}
          className={cn("relative h-6 w-11 rounded-full transition", enabled ? "bg-adc-primary" : "bg-slate-300")}
          aria-label="是否启用"
        >
          <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition", enabled ? "left-6" : "left-1")} />
        </button>
      </div>
      <Button variant="primary" className="w-full rounded-xl">
        保存角色设置
      </Button>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-adc-border bg-slate-50 px-3 py-2">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 truncate text-sm font-bold text-adc-text">{value}</div>
    </div>
  );
}
