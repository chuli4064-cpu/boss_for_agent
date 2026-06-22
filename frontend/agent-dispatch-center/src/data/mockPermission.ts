import {
  AlertTriangle,
  Bot,
  BriefcaseBusiness,
  Code2,
  Crown,
  Eye,
  FileText,
  LockKeyhole,
  Megaphone,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
} from "#lucide";
import type { LucideIcon } from "#lucide";

export type RoleStatus = "enabled" | "disabled";
export type PermissionStatus = "enabled" | "disabled";
export type PermissionKind = "菜单权限" | "操作权限" | "数据权限";

export interface PermissionStat {
  title: string;
  value: string;
  description: string;
  change: string;
  changeTone: "green" | "red";
  icon: LucideIcon;
  tone: "blue" | "green" | "purple" | "orange";
}

export interface PermissionRole {
  id: string;
  name: string;
  description: string;
  status: RoleStatus;
  members: number;
  permissionCount: number;
  createdAt: string;
  createdBy: string;
  icon: LucideIcon;
  tone: "blue" | "green" | "purple" | "orange" | "slate";
}

export interface PermissionTreeNode {
  id: string;
  name: string;
  children?: PermissionTreeNode[];
}

export interface PermissionRow {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  code: string;
  type: PermissionKind;
  status: PermissionStatus;
}

export interface RoleMember {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  status: "在线" | "离线";
}

export const permissionStats: PermissionStat[] = [
  {
    title: "角色总数",
    value: "8",
    description: "系统角色数量",
    change: "较上周 +1",
    changeTone: "green",
    icon: Users,
    tone: "blue",
  },
  {
    title: "成员总数",
    value: "42",
    description: "已授权成员",
    change: "较上周 +5",
    changeTone: "green",
    icon: UserPlus,
    tone: "green",
  },
  {
    title: "权限策略",
    value: "156",
    description: "细粒度策略",
    change: "较上周 +12",
    changeTone: "green",
    icon: Shield,
    tone: "purple",
  },
  {
    title: "敏感操作",
    value: "23",
    description: "需确认操作",
    change: "较上周 -3",
    changeTone: "red",
    icon: AlertTriangle,
    tone: "orange",
  },
];

export const roles: PermissionRole[] = [
  {
    id: "super_admin",
    name: "超级管理员",
    description: "拥有系统所有权限",
    status: "enabled",
    members: 1,
    permissionCount: 156,
    createdAt: "2024-01-15 10:30:00",
    createdBy: "admin",
    icon: Crown,
    tone: "blue",
  },
  {
    id: "system_admin",
    name: "系统管理员",
    description: "管理系统配置与基础数据",
    status: "enabled",
    members: 3,
    permissionCount: 128,
    createdAt: "2024-02-02 09:18:00",
    createdBy: "admin",
    icon: Settings,
    tone: "purple",
  },
  {
    id: "developer",
    name: "开发工程师",
    description: "开发与调试相关权限",
    status: "enabled",
    members: 12,
    permissionCount: 96,
    createdAt: "2024-02-18 14:06:00",
    createdBy: "system_admin",
    icon: Code2,
    tone: "green",
  },
  {
    id: "product_manager",
    name: "产品经理",
    description: "管理产品与需求文档",
    status: "enabled",
    members: 6,
    permissionCount: 74,
    createdAt: "2024-03-01 11:40:00",
    createdBy: "admin",
    icon: BriefcaseBusiness,
    tone: "orange",
  },
  {
    id: "operator",
    name: "运营人员",
    description: "运营与数据监控权限",
    status: "enabled",
    members: 8,
    permissionCount: 68,
    createdAt: "2024-03-11 16:22:00",
    createdBy: "system_admin",
    icon: Megaphone,
    tone: "blue",
  },
  {
    id: "member",
    name: "普通成员",
    description: "基础访问权限",
    status: "enabled",
    members: 10,
    permissionCount: 36,
    createdAt: "2024-04-08 09:45:00",
    createdBy: "system_admin",
    icon: UserRound,
    tone: "slate",
  },
  {
    id: "guest",
    name: "访客",
    description: "只读访问权限",
    status: "disabled",
    members: 1,
    permissionCount: 12,
    createdAt: "2024-04-20 13:12:00",
    createdBy: "admin",
    icon: Eye,
    tone: "orange",
  },
  {
    id: "auditor",
    name: "审计员",
    description: "查看日志与审计权限",
    status: "enabled",
    members: 2,
    permissionCount: 42,
    createdAt: "2024-05-05 10:05:00",
    createdBy: "admin",
    icon: ScrollText,
    tone: "purple",
  },
];

export const permissionsTree: PermissionTreeNode[] = [
  {
    id: "all",
    name: "全部权限",
    children: [
      { id: "dashboard", name: "仪表盘权限" },
      { id: "agents", name: "Agent 管理" },
      { id: "workflows", name: "工作流管理" },
      { id: "runs", name: "运行任务" },
      { id: "traces", name: "运行监控" },
      { id: "tools", name: "工具管理" },
      { id: "knowledge", name: "知识中心" },
      { id: "system", name: "系统管理" },
      { id: "permissions", name: "权限管理" },
    ],
  },
];

export const permissionTable: PermissionRow[] = [
  {
    id: "dashboard_view",
    categoryId: "dashboard",
    name: "查看仪表盘",
    description: "查看系统仪表盘和统计信息",
    code: "dashboard:view",
    type: "菜单权限",
    status: "enabled",
  },
  {
    id: "dashboard_export",
    categoryId: "dashboard",
    name: "导出仪表盘数据",
    description: "导出仪表盘数据报表",
    code: "dashboard:export",
    type: "操作权限",
    status: "enabled",
  },
  {
    id: "system_config",
    categoryId: "system",
    name: "系统配置管理",
    description: "修改系统基础配置",
    code: "system:config",
    type: "操作权限",
    status: "enabled",
  },
  {
    id: "system_user_manage",
    categoryId: "permissions",
    name: "用户与角色管理",
    description: "创建、编辑、删除用户和角色",
    code: "system:user:manage",
    type: "操作权限",
    status: "enabled",
  },
  {
    id: "audit_log_view",
    categoryId: "traces",
    name: "查看审计日志",
    description: "查看系统操作审计日志",
    code: "audit:log:view",
    type: "数据权限",
    status: "enabled",
  },
  {
    id: "audit_log_delete",
    categoryId: "traces",
    name: "删除审计日志",
    description: "删除系统审计日志",
    code: "audit:log:delete",
    type: "操作权限",
    status: "disabled",
  },
  {
    id: "agent_register",
    categoryId: "agents",
    name: "注册 Agent",
    description: "注册新的网站 Agent 专员",
    code: "agent:register",
    type: "操作权限",
    status: "enabled",
  },
  {
    id: "workflow_publish",
    categoryId: "workflows",
    name: "发布工作流",
    description: "发布多智能体协同工作流",
    code: "workflow:publish",
    type: "操作权限",
    status: "enabled",
  },
  {
    id: "tool_secret_read",
    categoryId: "tools",
    name: "查看工具密钥",
    description: "查看工具与插件的敏感配置",
    code: "tool:secret:read",
    type: "数据权限",
    status: "disabled",
  },
  {
    id: "knowledge_import",
    categoryId: "knowledge",
    name: "导入知识库",
    description: "上传文件并导入知识中心",
    code: "knowledge:import",
    type: "操作权限",
    status: "enabled",
  },
];

export const roleMembers: Record<string, RoleMember[]> = {
  super_admin: [
    { id: "u_admin", name: "Admin", email: "admin@company.com", joinedAt: "2024-01-15", status: "在线" },
  ],
  system_admin: [
    { id: "u_lina", name: "Lina Chen", email: "lina.chen@company.com", joinedAt: "2024-02-02", status: "在线" },
    { id: "u_hao", name: "Hao Wang", email: "hao.wang@company.com", joinedAt: "2024-02-09", status: "离线" },
    { id: "u_ming", name: "Ming Zhao", email: "ming.zhao@company.com", joinedAt: "2024-03-14", status: "在线" },
  ],
  developer: [
    { id: "u_dev1", name: "Dev Team A", email: "dev-a@company.com", joinedAt: "2024-02-18", status: "在线" },
    { id: "u_dev2", name: "Dev Team B", email: "dev-b@company.com", joinedAt: "2024-03-21", status: "离线" },
  ],
};

export const selectedPermissionIcons = [ShieldCheck, LockKeyhole, Bot, FileText, UserCheck];
