import type { LucideIcon } from "#lucide";

export type PageKey =
  | "Dashboard"
  | "Agents"
  | "Workflows"
  | "Runs"
  | "Traces"
  | "Tools"
  | "Knowledge"
  | "Database"
  | "Permissions"
  | "Settings";

export type Status =
  | "Online"
  | "Running"
  | "Completed"
  | "Waiting"
  | "Review"
  | "Offline"
  | "Error"
  | "Pending"
  | "Live"
  | "Published";

export type AgentType =
  | "planner"
  | "search"
  | "analysis"
  | "writer"
  | "reviewer"
  | "developer"
  | "tool"
  | "memory";

export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  status: Status;
  description: string;
  capabilityTags: string[];
  tools: string[];
  reliability: string;
  avgLatency: string;
  costLevel: "Low" | "Medium" | "High";
  color: "blue" | "emerald" | "purple" | "amber" | "cyan" | "slate";
  icon: LucideIcon;
}

export interface AgentActivity {
  time: string;
  agent: string;
  event: string;
  status: Status;
  duration: string;
  initiator: string;
  note: string;
}

export interface Metric {
  label: string;
  value: string;
  caption?: string;
  delta?: string;
  status?: Status;
  icon?: LucideIcon;
}

export interface LibraryNode {
  id: string;
  name: string;
  subtitle: string;
  group: "Agents" | "Tools" | "System";
  color: Agent["color"];
  icon: LucideIcon;
}

export interface CanvasNode {
  id: string;
  order: number;
  name: string;
  description: string;
  tokens: string;
  status: Status;
  color: Agent["color"] | "orange";
  icon: LucideIcon;
  x: number;
  y: number;
}

export interface TimelineStep {
  id: number;
  time: string;
  offset: string;
  event: string;
  description: string;
  status: Status;
  duration: string;
  icon: LucideIcon;
  selected?: boolean;
}

export interface RecentRun {
  id: string;
  title: string;
  status: Status;
  time: string;
}

export interface ToolLog {
  time: string;
  tool: string;
  agent: string;
  status: Status;
  duration: string;
  tokens: string;
  cost: string;
}

export interface ActionInputDto {
  name: string;
  type: string;
  required: boolean;
}

export interface ActionExecutorDto {
  type: "selector" | "function" | "scroll";
  target: string;
  operation: string;
}

export interface ActionManifestDto {
  action_id: string;
  page_match: string;
  description: string;
  inputs: ActionInputDto[];
  executor: ActionExecutorDto;
  risk_level: "low" | "medium" | "high";
  requires_confirm: boolean;
  permission: string;
  examples: string[];
}

export interface SiteAgentDto {
  site_id: string;
  name: string;
  base_urls: string[];
  owner: string;
  status: "enabled" | "disabled";
  description: string;
  version: string;
  capabilities: string[];
  actions: ActionManifestDto[];
}

export type AgentInstanceStatus = "idle" | "running" | "paused" | "takeover" | "stopped";

export interface AgentInstanceDto {
  instance_id: string;
  site_id: string;
  site_name: string;
  operator: string;
  control_mode: string;
  status: AgentInstanceStatus;
  current_task: string;
  current_page: string;
  active_run_id: string | null;
  created_at: string;
  updated_at: string;
}

export type TaskRunStatus = "planned" | "waiting_confirmation" | "completed" | "failed" | "cancelled";

export interface TaskRunDto {
  run_id: string;
  instance_id: string;
  site_id: string;
  objective: string;
  status: TaskRunStatus;
  steps: Record<string, unknown>[];
  result: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AuditEntryDto {
  event_id: string;
  event_type: string;
  created_at: string;
  payload: Record<string, unknown>;
}

export type DashboardIconKey =
  | "activity"
  | "book_open"
  | "bot"
  | "boxes"
  | "check"
  | "circle_play"
  | "clipboard_list"
  | "database"
  | "download"
  | "file_text"
  | "git_branch"
  | "help_circle"
  | "line_chart"
  | "network"
  | "plus"
  | "settings";

export type DashboardTone = "blue" | "purple" | "green" | "orange" | "slate";
export type DashboardActivityTone = "green" | "cyan" | "orange" | "amber" | "red" | "blue";
export type DashboardStatusDto = "running" | "waiting" | "paused" | "success" | "error" | "online" | "idle" | "offline";

export interface DashboardMetricCardDto {
  title: string;
  value: string;
  trend: string;
  trend_tone: "up" | "down" | "good";
  icon: DashboardIconKey;
  icon_tone: "blue" | "purple" | "green" | "orange";
  chart_type: "line" | "bar";
  chart_tone: "blue" | "green" | "orange";
  values: number[];
}

export interface DashboardRunningTaskDto {
  title: string;
  tags: string[];
  status: DashboardStatusDto;
  progress: number;
  icon: DashboardIconKey;
  tone: DashboardTone;
}

export interface DashboardAgentStatusDto {
  label: string;
  count: number;
  percent: string;
  color: string;
}

export interface DashboardActivityDto {
  title: string;
  description: string;
  time: string;
  icon: DashboardIconKey;
  tone: DashboardActivityTone;
}

export interface DashboardResourceItemDto {
  label: string;
  value: string;
  tone: "blue" | "green" | "purple";
  values: number[];
}

export interface DashboardTrendDto {
  title: string;
  label: string;
  total: string;
  change: string;
  dates: string[];
  values: number[];
}

export interface DashboardQuickActionDto {
  label: string;
  icon: DashboardIconKey;
  tone: DashboardTone;
  route: PageKey;
}

export interface DashboardSystemStatusDto {
  title: string;
  status: string;
  sites: {
    label: string;
    value: string;
    percent: string;
    progress: number;
  };
  runs: {
    label: string;
    value: string;
    percent: string;
    progress: number;
  };
}

export interface DashboardSummaryDto {
  generated_at: string;
  total_sites: number;
  enabled_sites: number;
  disabled_sites: number;
  total_agents: number;
  active_agents: number;
  running_agents: number;
  stopped_agents: number;
  total_runs: number;
  running_tasks: number;
  completed_runs: number;
  failed_runs: number;
  cancelled_runs: number;
  today_runs: number;
  today_action_events: number;
  success_rate: number | null;
  avg_duration_ms: number | null;
  token_total: number | null;
  cost_total: number | null;
  recent_runs: Record<string, unknown>[];
  recent_activity: AuditEntryDto[];
  metric_cards: DashboardMetricCardDto[];
  running_task_cards: DashboardRunningTaskDto[];
  agent_statuses: DashboardAgentStatusDto[];
  recent_activity_cards: DashboardActivityDto[];
  resource_usage: DashboardResourceItemDto[];
  task_trend: DashboardTrendDto;
  quick_actions: DashboardQuickActionDto[];
  system_status: DashboardSystemStatusDto;
}

export interface AgentMessageDto {
  message_id: string;
  from_instance_id: string;
  from_site_id: string;
  to_instance_id: string;
  to_site_id: string;
  channel: string;
  content: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export type PermissionRoleStatus = "enabled" | "disabled";
export type PermissionItemStatus = "enabled" | "disabled";
export type PermissionKind = "菜单权限" | "操作权限" | "数据权限";

export interface PermissionStatDto {
  title: string;
  value: string;
  description: string;
  change: string;
  change_tone: "green" | "red";
  icon: string;
  tone: "blue" | "green" | "purple" | "orange";
}

export interface PermissionRoleDto {
  id: string;
  name: string;
  description: string;
  status: PermissionRoleStatus;
  members: number;
  permission_count: number;
  created_at: string;
  created_by: string;
  icon: string;
  tone: "blue" | "green" | "purple" | "orange" | "slate";
}

export interface PermissionTreeNodeDto {
  id: string;
  name: string;
  children?: PermissionTreeNodeDto[];
}

export interface PermissionItemDto {
  id: string;
  category_id: string;
  name: string;
  description: string;
  code: string;
  type: PermissionKind;
  status: PermissionItemStatus;
}

export interface PermissionMemberDto {
  id: string;
  role_id: string;
  name: string;
  email: string;
  joined_at: string;
  status: "在线" | "离线";
}

export interface PermissionOverviewDto {
  stats: PermissionStatDto[];
  roles: PermissionRoleDto[];
  permission_tree: PermissionTreeNodeDto[];
  permissions: PermissionItemDto[];
  members: Record<string, PermissionMemberDto[]>;
}

export type DatabaseType = "mysql" | "postgresql";
export type DatabaseConnectionStatus = "online" | "offline" | "error" | "unknown";
export type DatabaseSensitiveLevel = "low" | "medium" | "high";

export interface DatabaseStatsDto {
  totalConnections: number;
  onlineConnections: number;
  totalTables: number;
  todayQueries: number;
  errorConnections: number;
}

export interface DatabaseConnectionDto {
  id: string;
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  database: string;
  status: DatabaseConnectionStatus;
  tableCount: number;
  fieldCount: number;
  owner: string;
  lastSyncAt: string;
  agentCount: number;
  description: string;
}

export interface DatabaseConnectionDetailDto extends DatabaseConnectionDto {
  username: string;
  sslEnabled: boolean;
  poolSize: number;
  timeout: number;
  lastTestAt: string;
  todayQueries: number;
  avgLatency: string;
  successRate: number | null;
}

export interface CreateDatabaseConnectionPayload {
  name: string;
  type: DatabaseType;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  sslEnabled: boolean;
  poolSize: number;
  timeout: number;
  description: string;
}

export interface TestDatabaseConnectionPayload {
  id?: string;
  type?: DatabaseType;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  sslEnabled?: boolean;
}

export interface DatabaseConnectionTestResultDto {
  success: boolean;
  latency?: number;
  message?: string;
  database?: string;
  detectedTables?: number;
  errorCode?: string;
}

export interface DatabaseTableDto {
  tableName: string;
  comment: string;
  rowCount: number;
  fieldCount: number;
  primaryKey: string;
  lastSyncAt: string;
  agentAccess: "allowed" | "denied" | "restricted";
  sensitiveLevel: DatabaseSensitiveLevel;
}

export interface DatabaseColumnDto {
  name: string;
  type: string;
  comment: string;
  isPrimaryKey: boolean;
  isIndexed: boolean;
  isSensitive: boolean;
  isMasked: boolean;
  queryable: boolean;
}

export interface DatabasePreviewDto {
  columns: string[];
  rows: Record<string, unknown>[];
  masked: boolean;
  limit: number;
}

export interface DatabaseQueryRequestDto {
  connectionId: string;
  sql: string;
  agentId?: string;
}

export interface DatabaseQueryResultDto {
  success: boolean;
  duration: number;
  rowCount: number;
  columns: string[];
  rows: Record<string, unknown>[];
  message?: string;
}

export interface DatabaseSyncLogDto {
  id: string;
  time: string;
  databaseName: string;
  type: string;
  status: "success" | "failed" | "running";
  detail: string;
  duration: string;
  operator: string;
}

export interface AgentDatabaseBindingDto {
  agentId: string;
  agentName: string;
  allowedDatabases: number;
  allowedTables: number;
  sensitivePolicy: "auto_mask" | "deny_sensitive" | "allow";
  maxRows: number;
  sqlAllowed: boolean;
  writeAllowed: boolean;
  approvalRequired: boolean;
  allowedTableNames?: string[];
}
