from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Any, Literal

from .audit import AuditLogService


PermissionStatus = Literal["enabled", "disabled"]
RoleStatus = Literal["enabled", "disabled"]
PermissionKind = Literal["菜单权限", "操作权限", "数据权限"]


class PermissionError(ValueError):
    pass


@dataclass(frozen=True)
class PermissionStat:
    title: str
    value: str
    description: str
    change: str
    change_tone: Literal["green", "red"]
    icon: str
    tone: Literal["blue", "green", "purple", "orange"]

    def to_dict(self) -> dict[str, Any]:
        return {
            "title": self.title,
            "value": self.value,
            "description": self.description,
            "change": self.change,
            "change_tone": self.change_tone,
            "icon": self.icon,
            "tone": self.tone,
        }


@dataclass(frozen=True)
class PermissionRole:
    id: str
    name: str
    description: str
    status: RoleStatus
    members: int
    permission_count: int
    created_at: str
    created_by: str
    icon: str
    tone: Literal["blue", "green", "purple", "orange", "slate"]

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "status": self.status,
            "members": self.members,
            "permission_count": self.permission_count,
            "created_at": self.created_at,
            "created_by": self.created_by,
            "icon": self.icon,
            "tone": self.tone,
        }


@dataclass(frozen=True)
class PermissionTreeNode:
    id: str
    name: str
    children: tuple["PermissionTreeNode", ...] = ()

    def to_dict(self) -> dict[str, Any]:
        payload: dict[str, Any] = {"id": self.id, "name": self.name}
        if self.children:
            payload["children"] = [child.to_dict() for child in self.children]
        return payload


@dataclass(frozen=True)
class PermissionItem:
    id: str
    category_id: str
    name: str
    description: str
    code: str
    type: PermissionKind
    status: PermissionStatus

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "category_id": self.category_id,
            "name": self.name,
            "description": self.description,
            "code": self.code,
            "type": self.type,
            "status": self.status,
        }


@dataclass(frozen=True)
class RoleMember:
    id: str
    role_id: str
    name: str
    email: str
    joined_at: str
    status: Literal["在线", "离线"]

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "role_id": self.role_id,
            "name": self.name,
            "email": self.email,
            "joined_at": self.joined_at,
            "status": self.status,
        }


class PermissionManagementService:
    def __init__(self, audit_log: AuditLogService) -> None:
        self.audit_log = audit_log
        self._roles: dict[str, PermissionRole] = {role.id: role for role in seed_roles()}
        self._permissions: dict[str, PermissionItem] = {
            permission.id: permission for permission in seed_permissions()
        }
        self._members: dict[str, list[RoleMember]] = seed_members()
        self._tree = seed_tree()

    def overview(self) -> dict[str, Any]:
        return {
            "stats": [item.to_dict() for item in self._stats()],
            "roles": [item.to_dict() for item in self._roles.values()],
            "permission_tree": [item.to_dict() for item in self._tree],
            "permissions": [item.to_dict() for item in self._permissions.values()],
            "members": {
                role_id: [member.to_dict() for member in members]
                for role_id, members in self._members.items()
            },
        }

    def set_permission_status(self, permission_id: str, status: str) -> PermissionItem:
        if status not in {"enabled", "disabled"}:
            raise PermissionError("权限状态必须是 enabled 或 disabled")
        permission = self._permissions.get(permission_id)
        if permission is None:
            raise PermissionError(f"权限不存在：{permission_id}")
        updated = replace(permission, status=status)  # type: ignore[arg-type]
        self._permissions[permission_id] = updated
        self.audit_log.record(
            "permission_status_changed",
            {"permission_id": permission_id, "code": permission.code, "status": status},
        )
        return updated

    def set_role_status(self, role_id: str, status: str) -> PermissionRole:
        if status not in {"enabled", "disabled"}:
            raise PermissionError("角色状态必须是 enabled 或 disabled")
        role = self._roles.get(role_id)
        if role is None:
            raise PermissionError(f"角色不存在：{role_id}")
        updated = replace(role, status=status)  # type: ignore[arg-type]
        self._roles[role_id] = updated
        self.audit_log.record(
            "role_status_changed",
            {"role_id": role_id, "role_name": role.name, "status": status},
        )
        return updated

    def _stats(self) -> list[PermissionStat]:
        return [
            PermissionStat(
                title="角色总数",
                value=str(len(self._roles)),
                description="系统角色数量",
                change="较上周 +1",
                change_tone="green",
                icon="Users",
                tone="blue",
            ),
            PermissionStat(
                title="成员总数",
                value="42",
                description="已授权成员",
                change="较上周 +5",
                change_tone="green",
                icon="UserPlus",
                tone="green",
            ),
            PermissionStat(
                title="权限策略",
                value="156",
                description="细粒度策略",
                change="较上周 +12",
                change_tone="green",
                icon="Shield",
                tone="purple",
            ),
            PermissionStat(
                title="敏感操作",
                value="23",
                description="需确认操作",
                change="较上周 -3",
                change_tone="red",
                icon="AlertTriangle",
                tone="orange",
            ),
        ]


def seed_roles() -> list[PermissionRole]:
    return [
        PermissionRole("super_admin", "超级管理员", "拥有系统所有权限", "enabled", 1, 156, "2024-01-15 10:30:00", "admin", "Crown", "blue"),
        PermissionRole("system_admin", "系统管理员", "管理系统配置与基础数据", "enabled", 3, 128, "2024-02-02 09:18:00", "admin", "Settings", "purple"),
        PermissionRole("developer", "开发工程师", "开发与调试相关权限", "enabled", 12, 96, "2024-02-18 14:06:00", "system_admin", "Code2", "green"),
        PermissionRole("product_manager", "产品经理", "管理产品与需求文档", "enabled", 6, 74, "2024-03-01 11:40:00", "admin", "BriefcaseBusiness", "orange"),
        PermissionRole("operator", "运营人员", "运营与数据监控权限", "enabled", 8, 68, "2024-03-11 16:22:00", "system_admin", "Megaphone", "blue"),
        PermissionRole("member", "普通成员", "基础访问权限", "enabled", 10, 36, "2024-04-08 09:45:00", "system_admin", "UserRound", "slate"),
        PermissionRole("guest", "访客", "只读访问权限", "disabled", 1, 12, "2024-04-20 13:12:00", "admin", "Eye", "orange"),
        PermissionRole("auditor", "审计员", "查看日志与审计权限", "enabled", 2, 42, "2024-05-05 10:05:00", "admin", "ScrollText", "purple"),
    ]


def seed_tree() -> list[PermissionTreeNode]:
    return [
        PermissionTreeNode(
            "all",
            "全部权限",
            (
                PermissionTreeNode("dashboard", "仪表盘权限"),
                PermissionTreeNode("agents", "Agent 管理"),
                PermissionTreeNode("workflows", "工作流管理"),
                PermissionTreeNode("runs", "运行任务"),
                PermissionTreeNode("traces", "运行监控"),
                PermissionTreeNode("tools", "工具管理"),
                PermissionTreeNode("knowledge", "知识中心"),
                PermissionTreeNode("system", "系统管理"),
                PermissionTreeNode("permissions", "权限管理"),
            ),
        )
    ]


def seed_permissions() -> list[PermissionItem]:
    return [
        PermissionItem("dashboard_view", "dashboard", "查看仪表盘", "查看系统仪表盘和统计信息", "dashboard:view", "菜单权限", "enabled"),
        PermissionItem("dashboard_export", "dashboard", "导出仪表盘数据", "导出仪表盘数据报表", "dashboard:export", "操作权限", "enabled"),
        PermissionItem("system_config", "system", "系统配置管理", "修改系统基础配置", "system:config", "操作权限", "enabled"),
        PermissionItem("system_user_manage", "permissions", "用户与角色管理", "创建、编辑、删除用户和角色", "system:user:manage", "操作权限", "enabled"),
        PermissionItem("audit_log_view", "traces", "查看审计日志", "查看系统操作审计日志", "audit:log:view", "数据权限", "enabled"),
        PermissionItem("audit_log_delete", "traces", "删除审计日志", "删除系统审计日志", "audit:log:delete", "操作权限", "disabled"),
        PermissionItem("agent_register", "agents", "注册 Agent", "注册新的网站 Agent 专员", "agent:register", "操作权限", "enabled"),
        PermissionItem("workflow_publish", "workflows", "发布工作流", "发布多智能体协同工作流", "workflow:publish", "操作权限", "enabled"),
        PermissionItem("tool_secret_read", "tools", "查看工具密钥", "查看工具与插件的敏感配置", "tool:secret:read", "数据权限", "disabled"),
        PermissionItem("knowledge_import", "knowledge", "导入知识库", "上传文件并导入知识中心", "knowledge:import", "操作权限", "enabled"),
    ]


def seed_members() -> dict[str, list[RoleMember]]:
    return {
        "super_admin": [
            RoleMember("u_admin", "super_admin", "Admin", "admin@company.com", "2024-01-15", "在线"),
        ],
        "system_admin": [
            RoleMember("u_lina", "system_admin", "Lina Chen", "lina.chen@company.com", "2024-02-02", "在线"),
            RoleMember("u_hao", "system_admin", "Hao Wang", "hao.wang@company.com", "2024-02-09", "离线"),
            RoleMember("u_ming", "system_admin", "Ming Zhao", "ming.zhao@company.com", "2024-03-14", "在线"),
        ],
        "developer": [
            RoleMember("u_dev1", "developer", "Dev Team A", "dev-a@company.com", "2024-02-18", "在线"),
            RoleMember("u_dev2", "developer", "Dev Team B", "dev-b@company.com", "2024-03-21", "离线"),
        ],
    }
