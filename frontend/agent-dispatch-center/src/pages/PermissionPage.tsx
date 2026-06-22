import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "#lucide";
import { ENABLE_MOCK_FALLBACK } from "../api/client";
import { getPermissionOverview, setPermissionRoleStatus, setPermissionStatus } from "../api/permissionsApi";
import { PermissionHeader } from "../components/permission/PermissionHeader";
import { PermissionTable } from "../components/permission/PermissionTable";
import { PermissionTree } from "../components/permission/PermissionTree";
import { RoleDetailPanel } from "../components/permission/RoleDetailPanel";
import { RoleListPanel } from "../components/permission/RoleListPanel";
import { StatsCards } from "../components/permission/StatsCards";
import { StatusBadge } from "../components/permission/StatusBadge";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Tabs } from "../components/ui/Tabs";
import { cn } from "../components/ui/cn";
import { permissionStats, permissionTable, permissionsTree, roleMembers, roles as fallbackRoles } from "../data/mockPermission";
import type { PermissionItemDto, PermissionOverviewDto, PermissionRoleDto, PermissionRoleStatus, PermissionMemberDto } from "../types";

export function PermissionPage() {
  const [selectedRoleId, setSelectedRoleId] = useState("super_admin");
  const [selectedTreeId, setSelectedTreeId] = useState("all");
  const [activeTab, setActiveTab] = useState("权限配置");
  const [overview, setOverview] = useState<PermissionOverviewDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadPermissions() {
    setIsLoading(true);
    setError(null);
    try {
      const payload = await getPermissionOverview();
      setOverview(payload);
      if (!payload.roles.some((role) => role.id === selectedRoleId)) {
        setSelectedRoleId(payload.roles[0]?.id ?? "");
      }
    } catch (caught) {
      if (ENABLE_MOCK_FALLBACK) {
        const fallback = fallbackPermissionOverview();
        setOverview(fallback);
        if (!fallback.roles.some((role) => role.id === selectedRoleId)) {
          setSelectedRoleId(fallback.roles[0]?.id ?? "");
        }
        setError(`${caught instanceof Error ? caught.message : "权限数据加载失败"}，已切换 mock fallback。`);
      } else {
        setError(caught instanceof Error ? caught.message : "权限数据加载失败");
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPermissions();
  }, []);

  const roles = overview?.roles ?? [];
  const permissions = overview?.permissions ?? [];
  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0];
  const selectedMembers = selectedRole ? overview?.members[selectedRole.id] ?? [] : [];

  const visiblePermissions = useMemo(() => {
    if (selectedTreeId === "all") return permissions;
    return permissions.filter((permission) => permission.category_id === selectedTreeId);
  }, [permissions, selectedTreeId]);

  async function togglePermission(permissionId: string) {
    const current = permissions.find((permission) => permission.id === permissionId);
    if (!current) return;
    const nextStatus = current.status === "enabled" ? "disabled" : "enabled";
    setError(null);
    try {
      const updated = await setPermissionStatus(permissionId, nextStatus);
      setOverview((currentOverview) =>
        currentOverview
          ? {
              ...currentOverview,
              permissions: currentOverview.permissions.map((permission) =>
                permission.id === updated.id ? updated : permission,
              ),
            }
          : currentOverview,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "权限状态更新失败");
    }
  }

  async function updateRoleStatus(roleId: string, status: PermissionRoleStatus) {
    setError(null);
    try {
      const updated = await setPermissionRoleStatus(roleId, status);
      setOverview((currentOverview) =>
        currentOverview
          ? {
              ...currentOverview,
              roles: currentOverview.roles.map((role) => (role.id === updated.id ? updated : role)),
            }
          : currentOverview,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "角色状态更新失败");
    }
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <PermissionHeader />
      <div className="border-b border-adc-border">
        <Tabs tabs={["角色管理", "成员管理", "权限策略", "操作日志"]} active="角色管理" />
      </div>
      {error ? <ErrorBanner message={error} onRetry={loadPermissions} /> : null}
      {isLoading ? <LoadingState /> : null}
      {!isLoading && overview && selectedRole ? (
        <>
          <StatsCards stats={overview.stats} />
          <section className="grid min-w-0 gap-4 xl:grid-cols-[300px_minmax(0,1fr)_340px]">
            <RoleListPanel roles={roles} selectedRoleId={selectedRole.id} onSelectRole={setSelectedRoleId} />

            <div className="h-[720px] min-w-0 overflow-hidden rounded-2xl border border-adc-border bg-white shadow-soft">
              <div className="border-b border-adc-border px-5">
                <Tabs tabs={["权限配置", "成员管理", "角色设置"]} active={activeTab} onChange={setActiveTab} />
              </div>
              {activeTab === "权限配置" ? (
                <div className="grid h-[678px] grid-cols-[220px_minmax(0,1fr)]">
                  <PermissionTree nodes={overview.permission_tree} selectedTreeId={selectedTreeId} onSelectTree={setSelectedTreeId} />
                  <PermissionTable rows={visiblePermissions} onTogglePermission={togglePermission} />
                </div>
              ) : null}
              {activeTab === "成员管理" ? (
                <MemberManagementPanel members={selectedMembers} role={selectedRole} />
              ) : null}
              {activeTab === "角色设置" ? (
                <RoleSettingsPanel role={selectedRole} onSetRoleStatus={updateRoleStatus} />
              ) : null}
            </div>

            <RoleDetailPanel
              key={selectedRole.id}
              role={selectedRole}
              permissions={permissions}
              members={selectedMembers}
              onSetRoleStatus={updateRoleStatus}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}

function fallbackPermissionOverview(): PermissionOverviewDto {
  return {
    stats: permissionStats.map((stat) => ({
      title: stat.title,
      value: stat.value,
      description: stat.description,
      change: stat.change,
      change_tone: stat.changeTone,
      icon: stat.title.includes("成员") ? "UserPlus" : stat.title.includes("敏感") ? "AlertTriangle" : stat.title.includes("权限") ? "Shield" : "Users",
      tone: stat.tone,
    })),
    roles: fallbackRoles.map((role) => ({
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status,
      members: role.members,
      permission_count: role.permissionCount,
      created_at: role.createdAt,
      created_by: role.createdBy,
      icon: iconForRole(role.id),
      tone: role.tone,
    })),
    permission_tree: permissionsTree,
    permissions: permissionTable.map((permission) => ({
      id: permission.id,
      category_id: permission.categoryId,
      name: permission.name,
      description: permission.description,
      code: permission.code,
      type: permission.type,
      status: permission.status,
    })),
    members: Object.fromEntries(
      Object.entries(roleMembers).map(([roleId, members]) => [
        roleId,
        members.map((member) => ({
          id: member.id,
          role_id: roleId,
          name: member.name,
          email: member.email,
          joined_at: member.joinedAt,
          status: member.status,
        })),
      ]),
    ),
  };
}

function iconForRole(roleId: string) {
  if (roleId.includes("super")) return "Crown";
  if (roleId.includes("system")) return "Settings";
  if (roleId.includes("developer")) return "Code2";
  if (roleId.includes("business")) return "BriefcaseBusiness";
  if (roleId.includes("guest")) return "Eye";
  return "UserRound";
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span>{message}</span>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold text-red-600 hover:bg-red-100">
        <RefreshCw className="h-4 w-4" />
        重试
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_340px]">
      {[0, 1, 2].map((item) => (
        <div key={item} className="h-[520px] animate-pulse rounded-2xl border border-adc-border bg-white shadow-soft">
          <div className="m-5 h-8 rounded bg-slate-100" />
          <div className="mx-5 mt-6 space-y-3">
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function MemberManagementPanel({ members, role }: { members: PermissionMemberDto[]; role: PermissionRoleDto }) {
  return (
    <section className="h-[678px] bg-white">
      <div className="flex items-center justify-between border-b border-adc-border px-5 py-4">
        <div>
          <h3 className="text-base font-bold text-adc-text">成员管理</h3>
          <p className="mt-1 text-xs text-adc-muted">当前角色：{role.name}，共 {role.members} 名成员</p>
        </div>
        <Button variant="primary" className="rounded-xl">添加成员</Button>
      </div>
      <div className="border-b border-adc-border p-4">
        <Input placeholder="搜索成员姓名或邮箱..." leadingIcon={<Search className="h-4 w-4" />} className="max-w-sm rounded-xl" />
      </div>
      <div className="adc-scrollbar h-[566px] overflow-y-auto p-4">
        {members.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {members.map((member) => (
              <div key={member.id} className="rounded-xl border border-adc-border bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-adc-primary to-adc-primary2 text-sm font-bold text-white">
                    {member.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-adc-text">{member.name}</div>
                    <div className="truncate text-xs text-adc-muted">{member.email}</div>
                  </div>
                  <StatusBadge status={member.status} />
                </div>
                <div className="mt-3 text-xs text-slate-500">加入时间：{member.joined_at}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-adc-border bg-slate-50 p-8 text-center text-sm text-adc-muted">当前角色暂无成员</div>
        )}
      </div>
    </section>
  );
}

function RoleSettingsPanel({
  role,
  onSetRoleStatus,
}: {
  role: PermissionRoleDto;
  onSetRoleStatus: (roleId: string, status: PermissionRoleStatus) => void;
}) {
  const enabled = role.status === "enabled";

  return (
    <section className="h-[678px] bg-white">
      <div className="border-b border-adc-border px-5 py-4">
        <h3 className="text-base font-bold text-adc-text">角色设置</h3>
        <p className="mt-1 text-xs text-adc-muted">维护角色基础信息、启停状态和安全边界</p>
      </div>
      <div className="max-w-2xl space-y-5 p-5">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">角色名称</span>
          <Input value={role.name} readOnly className="mt-2 rounded-xl" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">角色描述</span>
          <textarea
            value={role.description}
            readOnly
            className="mt-2 h-28 w-full resize-none rounded-xl border border-adc-border bg-white p-3 text-sm leading-6 text-adc-text"
          />
        </label>
        <div className="flex items-center justify-between rounded-xl border border-adc-border bg-slate-50 px-4 py-3">
          <div>
            <div className="text-sm font-bold text-adc-text">启用角色</div>
            <div className="mt-1 text-xs text-adc-muted">禁用后成员将失去该角色授予的权限</div>
          </div>
          <button
            type="button"
            onClick={() => onSetRoleStatus(role.id, enabled ? "disabled" : "enabled")}
            className={cn("relative h-6 w-11 rounded-full transition", enabled ? "bg-adc-primary" : "bg-slate-300")}
            aria-label="启用角色"
          >
            <span className={cn("absolute top-1 h-4 w-4 rounded-full bg-white transition", enabled ? "left-6" : "left-1")} />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" className="rounded-xl">重置</Button>
          <Button variant="primary" className="rounded-xl">保存设置</Button>
        </div>
      </div>
    </section>
  );
}
