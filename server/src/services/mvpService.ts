import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { allRows, getRow, jsonString, makeId, nowIso, parseJson, run, type Row } from "../db/index.ts";
import {
  executeReadonlySql,
  previewRemoteTable,
  readRemoteSchema,
  supportsRemoteConnection,
  testRemoteConnection,
  type StoredDatabaseConfig,
} from "./databaseRuntime.ts";

export class NotFoundError extends Error {}

type AgentRow = Row & {
  id: string;
  name: string;
  type: string;
  status: string;
  description: string;
  capabilities_json: string;
  tools_json: string;
  reliability: string;
  avg_latency: string;
  cost_level: string;
  color: string;
};

type RunRow = Row & {
  id: string;
  task_name: string;
  workflow_id: string;
  workflow_name: string;
  initiator: string;
  status: string;
  start_time: string;
  end_time: string;
  duration: string;
  agent_count: number;
  input_summary: string;
  output_summary: string;
  metadata_json: string;
};

type StepRow = Row & {
  id: string;
  run_id: string;
  agent: string;
  description: string;
  time: string;
  duration: string;
  status: string;
  order_index: number;
  logs_json: string;
  tool_calls_json: string;
};

type ToolRow = Row & {
  id: string;
  name: string;
  category: string;
  status: string;
  description: string;
  endpoint: string;
  permissions_json: string;
  config_json: string;
};

type DocumentRow = Row & {
  id: string;
  folder_id: string;
  name: string;
  type: string;
  category: string;
  size: string;
  uploader: string;
  updated_at_label: string;
  status: string;
  uploaded_at: string;
  last_updated_at: string;
  permissions_json: string;
  agents_json: string;
  tags_json: string;
  summary: string;
  storage_path: string;
};

type FolderRow = Row & { id: string; name: string; count?: number };

type RoleRow = Row & {
  id: string;
  name: string;
  description: string;
  status: string;
  member_count: number;
};

type DbConnectionRow = Row & {
  id: string;
  name: string;
  type: string;
  host: string;
  port: number;
  database_name: string;
  username: string;
  ssl_enabled: number;
  pool_size: number;
  timeout: number;
  status: string;
  table_count: number;
  field_count: number;
  owner: string;
  last_sync_at: string;
  last_test_at: string;
  agent_count: number;
  description: string;
  password_secret: string;
};

type DbTableRow = Row & {
  id: string;
  connection_id: string;
  table_schema: string;
  table_name: string;
  comment: string;
  row_count: number;
  field_count: number;
  primary_key: string;
  sensitive_level: string;
  agent_access: string;
  last_sync_at: string;
};

type DbColumnRow = Row & {
  id: string;
  connection_id: string;
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  comment: string;
  is_primary_key: number;
  is_indexed: number;
  is_sensitive: number;
  is_masked: number;
  queryable: number;
};

type DbQueryLogRow = Row & {
  id: string;
  connection_id: string;
  sql_text: string;
  operator: string;
  agent_id: string;
  status: string;
  duration: number;
  row_count: number;
  error_message: string;
  created_at: string;
};

type DbSyncLogRow = Row & {
  id: string;
  connection_id: string;
  time: string;
  database_name: string;
  type: string;
  status: string;
  detail: string;
  duration: string;
  operator: string;
};

type AgentDatabaseBindingRow = Row & {
  id: string;
  agent_id: string;
  agent_name: string;
  connection_id: string;
  allowed_databases: number;
  allowed_tables: number;
  sensitive_policy: string;
  max_rows: number;
  sql_allowed: number;
  write_allowed: number;
  approval_required: number;
  updated_at: string;
};

export function dashboardSummary() {
  const totalAgents = getCount("agents");
  const totalRuns = getCount("runs");
  const runningRuns = getScalar("SELECT COUNT(*) AS count FROM runs WHERE status IN ('运行中', '排队中')");
  const successRuns = getScalar("SELECT COUNT(*) AS count FROM runs WHERE status = '已完成'");
  const failedRuns = getScalar("SELECT COUNT(*) AS count FROM runs WHERE status = '失败'");
  const cancelledRuns = getScalar("SELECT COUNT(*) AS count FROM runs WHERE status = '已取消'");
  const totalTools = getCount("tools");
  const totalDocuments = getCount("knowledge_documents");
  const totalConnections = getCount("database_connections");
  const successRate = totalRuns ? Math.round((successRuns / totalRuns) * 1000) / 1000 : null;
  return {
    generated_at: nowIso(),
    total_sites: totalAgents,
    enabled_sites: totalAgents,
    disabled_sites: 0,
    total_agents: totalAgents,
    active_agents: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status IN ('Online', 'Running', 'Review')"),
    running_agents: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status = 'Running'"),
    stopped_agents: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status = 'Offline'"),
    total_runs: totalRuns,
    running_tasks: runningRuns,
    completed_runs: successRuns,
    failed_runs: failedRuns,
    cancelled_runs: cancelledRuns,
    today_runs: totalRuns,
    today_action_events: 0,
    success_rate: successRate,
    avg_duration_ms: null,
    token_total: null,
    cost_total: null,
    recent_runs: listRuns().slice(0, 5),
    recent_activity: [],
    metric_cards: [
      { title: "Agent 总数", value: String(totalAgents), trend: "SQLite 持久化", trend_tone: "good", icon: "bot", icon_tone: "blue", chart_type: "line", chart_tone: "blue", values: [2, 4, 5, 6, totalAgents] },
      { title: "运行总数", value: String(totalRuns), trend: `运行中 ${runningRuns}`, trend_tone: "up", icon: "circle_play", icon_tone: "green", chart_type: "bar", chart_tone: "green", values: [4, 8, 12, 16, totalRuns] },
      { title: "工具数量", value: String(totalTools), trend: "已注册", trend_tone: "good", icon: "boxes", icon_tone: "purple", chart_type: "line", chart_tone: "blue", values: [2, 3, 5, 7, totalTools] },
      { title: "知识资料", value: String(totalDocuments), trend: "SQLite 文档", trend_tone: "good", icon: "book_open", icon_tone: "orange", chart_type: "bar", chart_tone: "orange", values: [3, 5, 7, 9, totalDocuments] },
      { title: "数据库连接", value: String(totalConnections), trend: "后端保存", trend_tone: "good", icon: "database", icon_tone: "blue", chart_type: "line", chart_tone: "green", values: [1, 2, 3, 4, totalConnections] },
    ],
    running_task_cards: listRuns().filter((run) => run.status === "运行中" || run.status === "排队中").slice(0, 4).map((run) => ({
      title: run.taskName,
      tags: [run.workflow],
      status: run.status === "运行中" ? "running" : "waiting",
      progress: run.status === "运行中" ? 62 : 12,
      icon: "circle_play",
      tone: "blue",
    })),
    agent_statuses: [
      { label: "在线", count: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status = 'Online'"), percent: "50%", color: "#2563eb" },
      { label: "运行中", count: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status = 'Running'"), percent: "25%", color: "#10b981" },
      { label: "离线", count: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status = 'Offline'"), percent: "12%", color: "#94a3b8" },
    ],
    recent_activity_cards: [
      { title: "SQLite 后端已加载", description: "Dashboard 汇总来自 server/data/app.db", time: "刚刚", icon: "database", tone: "green" },
      { title: "运行记录可持久化", description: "Runs 页面刷新后数据不丢失", time: "刚刚", icon: "circle_play", tone: "blue" },
    ],
    resource_usage: [
      { label: "SQLite 数据库", value: "可用", tone: "blue", values: [20, 34, 45, 56, 68] },
      { label: "API 服务", value: "在线", tone: "green", values: [28, 36, 48, 64, 72] },
      { label: "Mock fallback", value: "备用", tone: "purple", values: [10, 12, 14, 12, 10] },
    ],
    task_trend: { title: "运行趋势", label: "近 7 天任务", total: String(totalRuns), change: "+0%", dates: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], values: [2, 3, 4, 5, 3, 2, totalRuns] },
    quick_actions: [
      { label: "创建 Agent", icon: "plus", tone: "blue", route: "Agents" },
      { label: "查看运行", icon: "circle_play", tone: "green", route: "Runs" },
      { label: "数据库接入", icon: "database", tone: "orange", route: "Database" },
    ],
    system_status: {
      title: "MVP 服务状态",
      status: "online",
      sites: { label: "API", value: "正常", percent: "100%", progress: 100 },
      runs: { label: "Runs", value: String(totalRuns), percent: "100%", progress: 100 },
    },
    totalAgents,
    activeAgents: getScalar("SELECT COUNT(*) AS count FROM agents WHERE status IN ('Online', 'Running', 'Review')"),
    totalRuns,
    runningRuns,
    successRate: totalRuns ? Math.round((successRuns / totalRuns) * 1000) / 10 : 0,
    totalTools,
    totalDocuments,
    totalConnections,
    metricCards: [
      { title: "Agent 总数", value: String(totalAgents), description: "SQLite 持久化数据", tone: "blue" },
      { title: "运行总数", value: String(totalRuns), description: `运行中 ${runningRuns}`, tone: "green" },
      { title: "工具数量", value: String(totalTools), description: "已注册工具", tone: "purple" },
      { title: "资料数量", value: String(totalDocuments), description: "知识中心文档", tone: "blue" },
      { title: "数据库连接", value: String(totalConnections), description: "后端保存配置", tone: "orange" },
    ],
  };
}

export function listAgents() {
  return allRows<AgentRow>("SELECT * FROM agents ORDER BY name").map(agentDto);
}

export function getAgent(id: string) {
  return agentDto(requireRow<AgentRow>("SELECT * FROM agents WHERE id = ?", [id], "Agent 不存在"));
}

export function createAgent(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("agent");
  const now = nowIso();
  run(
    `INSERT INTO agents (id, name, type, status, description, capabilities_json, tools_json, reliability, avg_latency, cost_level, color, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      requiredString(payload.name, "name 不能为空"),
      stringValue(payload.type) || "custom",
      stringValue(payload.status) || "Online",
      stringValue(payload.description),
      jsonString(arrayValue(payload.capabilityTags, payload.capabilities)),
      jsonString(arrayValue(payload.tools)),
      stringValue(payload.reliability),
      stringValue(payload.avgLatency),
      stringValue(payload.costLevel) || "Low",
      stringValue(payload.color) || "blue",
      now,
      now,
    ],
  );
  return getAgent(id);
}

export function updateAgent(id: string, payload: Record<string, unknown>) {
  getAgent(id);
  run(
    `UPDATE agents SET name = ?, type = ?, status = ?, description = ?, capabilities_json = ?, tools_json = ?, reliability = ?, avg_latency = ?, cost_level = ?, color = ?, updated_at = ? WHERE id = ?`,
    [
      requiredString(payload.name, "name 不能为空"),
      stringValue(payload.type) || "custom",
      stringValue(payload.status) || "Online",
      stringValue(payload.description),
      jsonString(arrayValue(payload.capabilityTags, payload.capabilities)),
      jsonString(arrayValue(payload.tools)),
      stringValue(payload.reliability),
      stringValue(payload.avgLatency),
      stringValue(payload.costLevel) || "Low",
      stringValue(payload.color) || "blue",
      nowIso(),
      id,
    ],
  );
  return getAgent(id);
}

export function deleteAgent(id: string) {
  getAgent(id);
  run("DELETE FROM agents WHERE id = ?", [id]);
  return { success: true };
}

export function listWorkflows() {
  return allRows("SELECT * FROM workflows ORDER BY updated_at DESC").map(workflowDto);
}

export function getWorkflow(id: string) {
  return workflowDto(requireRow("SELECT * FROM workflows WHERE id = ?", [id], "Workflow 不存在"));
}

export function createWorkflow(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("workflow");
  const now = nowIso();
  run(
    `INSERT INTO workflows (id, name, description, status, owner, nodes_json, edges_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, requiredString(payload.name, "name 不能为空"), stringValue(payload.description), stringValue(payload.status) || "draft", stringValue(payload.owner) || "Admin", jsonString(payload.nodes_json ?? payload.nodes ?? []), jsonString(payload.edges_json ?? payload.edges ?? []), now, now],
  );
  return getWorkflow(id);
}

export function updateWorkflow(id: string, payload: Record<string, unknown>) {
  getWorkflow(id);
  run(
    "UPDATE workflows SET name = ?, description = ?, status = ?, owner = ?, nodes_json = ?, edges_json = ?, updated_at = ? WHERE id = ?",
    [requiredString(payload.name, "name 不能为空"), stringValue(payload.description), stringValue(payload.status) || "draft", stringValue(payload.owner) || "Admin", jsonString(payload.nodes_json ?? payload.nodes ?? []), jsonString(payload.edges_json ?? payload.edges ?? []), nowIso(), id],
  );
  return getWorkflow(id);
}

export function deleteWorkflow(id: string) {
  getWorkflow(id);
  run("DELETE FROM workflows WHERE id = ?", [id]);
  return { success: true };
}

export function listRuns() {
  return allRows<RunRow>("SELECT * FROM runs ORDER BY created_at DESC").map(runRecordDto);
}

export function getRun(id: string) {
  const row = requireRow<RunRow>("SELECT * FROM runs WHERE id = ?", [id], "Run 不存在");
  return runDetailDto(row);
}

export function createRun(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("run");
  const now = nowIso();
  run(
    `INSERT INTO runs (id, task_name, workflow_id, workflow_name, initiator, status, start_time, end_time, duration, agent_count, input_summary, output_summary, metadata_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      requiredString(payload.taskName ?? payload.task_name, "taskName 不能为空"),
      stringValue(payload.workflowId ?? payload.workflow_id),
      stringValue(payload.workflow ?? payload.workflowName ?? payload.workflow_name) || "Manual Flow",
      stringValue(payload.initiator) || "Admin",
      stringValue(payload.status) || "排队中",
      stringValue(payload.startTime ?? payload.start_time) || "-",
      stringValue(payload.endTime ?? payload.end_time) || "-",
      stringValue(payload.duration) || "-",
      numberValue(payload.agentCount ?? payload.agent_count, 1),
      stringValue(payload.inputSummary ?? payload.input_summary),
      stringValue(payload.outputSummary ?? payload.output_summary),
      jsonString(payload.metadata ?? {}),
      now,
      now,
    ],
  );
  return getRun(id);
}

export function updateRun(id: string, payload: Record<string, unknown>) {
  getRun(id);
  run(
    `UPDATE runs SET task_name = ?, workflow_id = ?, workflow_name = ?, initiator = ?, status = ?, start_time = ?, end_time = ?, duration = ?, agent_count = ?, input_summary = ?, output_summary = ?, metadata_json = ?, updated_at = ? WHERE id = ?`,
    [
      requiredString(payload.taskName ?? payload.task_name, "taskName 不能为空"),
      stringValue(payload.workflowId ?? payload.workflow_id),
      stringValue(payload.workflow ?? payload.workflowName ?? payload.workflow_name) || "Manual Flow",
      stringValue(payload.initiator) || "Admin",
      stringValue(payload.status) || "排队中",
      stringValue(payload.startTime ?? payload.start_time) || "-",
      stringValue(payload.endTime ?? payload.end_time) || "-",
      stringValue(payload.duration) || "-",
      numberValue(payload.agentCount ?? payload.agent_count, 1),
      stringValue(payload.inputSummary ?? payload.input_summary),
      stringValue(payload.outputSummary ?? payload.output_summary),
      jsonString(payload.metadata ?? {}),
      nowIso(),
      id,
    ],
  );
  return getRun(id);
}

export function deleteRun(id: string) {
  getRun(id);
  run("DELETE FROM run_steps WHERE run_id = ?", [id]);
  run("DELETE FROM runs WHERE id = ?", [id]);
  return { success: true };
}

export function listRunSteps(runId: string) {
  requireRow("SELECT id FROM runs WHERE id = ?", [runId], "Run 不存在");
  return allRows<StepRow>("SELECT * FROM run_steps WHERE run_id = ? ORDER BY order_index", [runId]).map(stepDto);
}

export function createRunStep(runId: string, payload: Record<string, unknown>) {
  requireRow("SELECT id FROM runs WHERE id = ?", [runId], "Run 不存在");
  const id = stringValue(payload.id) || makeId("step");
  run(
    `INSERT INTO run_steps (id, run_id, agent, description, time, duration, status, order_index, logs_json, tool_calls_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, runId, requiredString(payload.agent, "agent 不能为空"), stringValue(payload.description), stringValue(payload.time) || "-", stringValue(payload.duration) || "-", stringValue(payload.status) || "等待中", numberValue(payload.orderIndex ?? payload.order_index, 0), jsonString(payload.logs ?? []), jsonString(payload.toolCalls ?? payload.tool_calls ?? []), nowIso()],
  );
  return stepDto(requireRow<StepRow>("SELECT * FROM run_steps WHERE id = ?", [id], "Run Step 不存在"));
}

export function listTools() {
  return allRows<ToolRow>("SELECT * FROM tools ORDER BY name").map(toolDto);
}

export function getTool(id: string) {
  return toolDto(requireRow<ToolRow>("SELECT * FROM tools WHERE id = ?", [id], "Tool 不存在"));
}

export function createTool(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("tool");
  const now = nowIso();
  run(
    `INSERT INTO tools (id, name, category, status, description, endpoint, permissions_json, config_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, requiredString(payload.name, "name 不能为空"), stringValue(payload.category) || "General", stringValue(payload.status) || "online", stringValue(payload.description), stringValue(payload.endpoint), jsonString(arrayValue(payload.permissions)), jsonString(payload.config ?? {}), now, now],
  );
  return getTool(id);
}

export function updateTool(id: string, payload: Record<string, unknown>) {
  getTool(id);
  run(
    "UPDATE tools SET name = ?, category = ?, status = ?, description = ?, endpoint = ?, permissions_json = ?, config_json = ?, updated_at = ? WHERE id = ?",
    [requiredString(payload.name, "name 不能为空"), stringValue(payload.category) || "General", stringValue(payload.status) || "online", stringValue(payload.description), stringValue(payload.endpoint), jsonString(arrayValue(payload.permissions)), jsonString(payload.config ?? {}), nowIso(), id],
  );
  return getTool(id);
}

export function deleteTool(id: string) {
  getTool(id);
  run("DELETE FROM tools WHERE id = ?", [id]);
  return { success: true };
}

export function listKnowledgeFolders() {
  return allRows<FolderRow>(
    `SELECT f.id, f.name, COUNT(d.id) AS count
     FROM knowledge_folders f
     LEFT JOIN knowledge_documents d ON d.folder_id = f.id OR f.id = 'all'
     GROUP BY f.id, f.name
     ORDER BY CASE WHEN f.id = 'all' THEN 0 ELSE 1 END, f.name`,
  );
}

export function createKnowledgeFolder(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("folder");
  const now = nowIso();
  run("INSERT INTO knowledge_folders (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)", [id, requiredString(payload.name, "name 不能为空"), now, now]);
  return requireRow("SELECT * FROM knowledge_folders WHERE id = ?", [id], "Folder 不存在");
}

export function updateKnowledgeFolder(id: string, payload: Record<string, unknown>) {
  requireRow("SELECT * FROM knowledge_folders WHERE id = ?", [id], "Folder 不存在");
  run("UPDATE knowledge_folders SET name = ?, updated_at = ? WHERE id = ?", [requiredString(payload.name, "name 不能为空"), nowIso(), id]);
  return requireRow("SELECT * FROM knowledge_folders WHERE id = ?", [id], "Folder 不存在");
}

export function deleteKnowledgeFolder(id: string) {
  if (id === "all") throw new Error("全部资料不能删除");
  requireRow("SELECT * FROM knowledge_folders WHERE id = ?", [id], "Folder 不存在");
  run("DELETE FROM knowledge_folders WHERE id = ?", [id]);
  return { success: true };
}

export function listKnowledgeDocuments() {
  return allRows<DocumentRow>("SELECT * FROM knowledge_documents ORDER BY created_at DESC").map(documentDto);
}

export function getKnowledgeDocument(id: string) {
  return documentDto(requireRow<DocumentRow>("SELECT * FROM knowledge_documents WHERE id = ?", [id], "Document 不存在"));
}

export function createKnowledgeDocument(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("doc");
  const now = nowIso();
  const category = stringValue(payload.category) || "全部资料";
  const folderId = knowledgeFolderId(payload.folderId ?? payload.folder_id, category);
  run(
    `INSERT INTO knowledge_documents (id, folder_id, name, type, category, size, uploader, updated_at_label, status, uploaded_at, last_updated_at, permissions_json, agents_json, tags_json, summary, storage_path, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, folderId, requiredString(payload.name, "name 不能为空"), stringValue(payload.type) || "PDF", category, stringValue(payload.size), stringValue(payload.uploader) || "Admin", stringValue(payload.updatedAt ?? payload.updated_at_label) || "刚刚", stringValue(payload.status) || "未索引", stringValue(payload.uploadedAt ?? payload.uploaded_at) || now, stringValue(payload.lastUpdatedAt ?? payload.last_updated_at) || now, jsonString(arrayValue(payload.permissions)), jsonString(arrayValue(payload.agents)), jsonString(arrayValue(payload.tags)), stringValue(payload.summary), stringValue(payload.storagePath ?? payload.storage_path), now, now],
  );
  return getKnowledgeDocument(id);
}

export function updateKnowledgeDocument(id: string, payload: Record<string, unknown>) {
  getKnowledgeDocument(id);
  const category = stringValue(payload.category) || "全部资料";
  const folderId = knowledgeFolderId(payload.folderId ?? payload.folder_id, category);
  run(
    `UPDATE knowledge_documents SET folder_id = ?, name = ?, type = ?, category = ?, size = ?, uploader = ?, updated_at_label = ?, status = ?, uploaded_at = ?, last_updated_at = ?, permissions_json = ?, agents_json = ?, tags_json = ?, summary = ?, storage_path = ?, updated_at = ? WHERE id = ?`,
    [folderId, requiredString(payload.name, "name 不能为空"), stringValue(payload.type) || "PDF", category, stringValue(payload.size), stringValue(payload.uploader) || "Admin", stringValue(payload.updatedAt ?? payload.updated_at_label) || "刚刚", stringValue(payload.status) || "未索引", stringValue(payload.uploadedAt ?? payload.uploaded_at) || nowIso(), stringValue(payload.lastUpdatedAt ?? payload.last_updated_at) || nowIso(), jsonString(arrayValue(payload.permissions)), jsonString(arrayValue(payload.agents)), jsonString(arrayValue(payload.tags)), stringValue(payload.summary), stringValue(payload.storagePath ?? payload.storage_path), nowIso(), id],
  );
  return getKnowledgeDocument(id);
}

export function deleteKnowledgeDocument(id: string) {
  getKnowledgeDocument(id);
  run("DELETE FROM knowledge_documents WHERE id = ?", [id]);
  return { success: true };
}

export function knowledgeOverview() {
  const folders = listKnowledgeFolders();
  const documents = listKnowledgeDocuments();
  const indexed = documents.filter((item) => item.status === "已索引").length;
  return {
    stats: [
      { title: "资料总数", value: String(documents.length), description: "SQLite 文档总数", icon: "FileText", tone: "blue" },
      { title: "文件夹数", value: String(folders.length), description: "文件夹分类总数", icon: "Folder", tone: "green" },
      { title: "本周上传", value: String(documents.length), description: "MVP seed 数据", icon: "CloudUpload", tone: "purple" },
      { title: "可被 Agent 引用", value: String(indexed), description: "已索引资料", icon: "Bot", tone: "blue" },
    ],
    folders,
    documents,
    recentUploads: documents.slice(0, 3).map((item) => ({ id: item.id, name: item.name, type: item.type, category: item.category, uploader: item.uploader, time: item.updatedAt, size: item.size })),
    selectedDocumentId: documents[0]?.id ?? "",
  };
}

export function listRoles() {
  return allRows<RoleRow>("SELECT * FROM roles ORDER BY name").map(roleDto);
}

export function getRole(id: string) {
  return roleDto(requireRow<RoleRow>("SELECT * FROM roles WHERE id = ?", [id], "Role 不存在"));
}

export function createRole(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("role");
  const now = nowIso();
  run("INSERT INTO roles (id, name, description, status, member_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [id, requiredString(payload.name, "name 不能为空"), stringValue(payload.description), stringValue(payload.status) || "enabled", numberValue(payload.memberCount ?? payload.member_count, 0), now, now]);
  return getRole(id);
}

export function updateRole(id: string, payload: Record<string, unknown>) {
  getRole(id);
  run("UPDATE roles SET name = ?, description = ?, status = ?, member_count = ?, updated_at = ? WHERE id = ?", [requiredString(payload.name, "name 不能为空"), stringValue(payload.description), stringValue(payload.status) || "enabled", numberValue(payload.memberCount ?? payload.member_count, 0), nowIso(), id]);
  return getRole(id);
}

export function deleteRole(id: string) {
  getRole(id);
  run("DELETE FROM roles WHERE id = ?", [id]);
  return { success: true };
}

export function listRolePermissions(roleId: string) {
  getRole(roleId);
  return allRows("SELECT id, role_id AS roleId, permission_key AS permissionKey, label, module, enabled FROM role_permissions WHERE role_id = ? ORDER BY module, permission_key", [roleId]);
}

export function saveRolePermissions(roleId: string, payload: Record<string, unknown>) {
  getRole(roleId);
  const permissions = Array.isArray(payload.permissions) ? payload.permissions : [];
  run("DELETE FROM role_permissions WHERE role_id = ?", [roleId]);
  for (const item of permissions) {
    if (!isRecord(item)) continue;
    run("INSERT INTO role_permissions (id, role_id, permission_key, label, module, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [makeId("perm"), roleId, requiredString(item.permissionKey ?? item.permission_key, "permissionKey 不能为空"), stringValue(item.label), stringValue(item.module), booleanValue(item.enabled, true) ? 1 : 0, nowIso()]);
  }
  return listRolePermissions(roleId);
}

export function permissionOverview() {
  const roles = allRows<RoleRow>("SELECT * FROM roles ORDER BY name").map((role, index) => {
    const permissionCount = getScalar("SELECT COUNT(*) AS count FROM role_permissions WHERE role_id = ? AND enabled = 1", [role.id]);
    return {
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status,
      members: role.member_count,
      permission_count: permissionCount,
      created_at: "2026-06-18",
      created_by: "System",
      icon: "shield",
      tone: ["blue", "green", "purple", "orange", "slate"][index % 5],
    };
  });
  const permissions = allRows("SELECT * FROM role_permissions ORDER BY module, permission_key").map((permission) => ({
    id: String(permission.id),
    category_id: String(permission.module),
    name: String(permission.label || permission.permission_key),
    description: `权限代码：${String(permission.permission_key)}`,
    code: String(permission.permission_key),
    type: String(permission.module) === "database" ? "数据权限" : "操作权限",
    status: Number(permission.enabled) ? "enabled" : "disabled",
  }));
  const modules = Array.from(new Set(permissions.map((item) => item.category_id)));
  const members = Object.fromEntries(roles.map((role) => [
    role.id,
    Array.from({ length: Math.min(3, role.members) }).map((_, index) => ({
      id: `${role.id}_member_${index + 1}`,
      role_id: role.id,
      name: `${role.name}成员${index + 1}`,
      email: `${role.id}_${index + 1}@company.local`,
      joined_at: "2026-06-18",
      status: index % 2 === 0 ? "在线" : "离线",
    })),
  ]));
  return {
    stats: [
      { title: "角色总数", value: String(roles.length), description: "SQLite roles", change: "+0", change_tone: "green", icon: "shield", tone: "blue" },
      { title: "权限项", value: String(permissions.length), description: "SQLite role_permissions", change: "+0", change_tone: "green", icon: "key", tone: "green" },
      { title: "成员数", value: String(roles.reduce((sum, role) => sum + role.members, 0)), description: "种子成员数", change: "+0", change_tone: "green", icon: "users", tone: "purple" },
    ],
    roles,
    permission_tree: [{ id: "all", name: "全部权限" }, ...modules.map((module) => ({ id: module, name: module }))],
    permissions,
    members,
  };
}

export function setPermissionStatus(permissionId: string, status: string) {
  requireRow("SELECT id FROM role_permissions WHERE id = ?", [permissionId], "权限不存在");
  run("UPDATE role_permissions SET enabled = ? WHERE id = ?", [status === "enabled" ? 1 : 0, permissionId]);
  const permission = allRows("SELECT * FROM role_permissions WHERE id = ?", [permissionId]).map((item) => ({
    id: String(item.id),
    category_id: String(item.module),
    name: String(item.label || item.permission_key),
    description: `权限代码：${String(item.permission_key)}`,
    code: String(item.permission_key),
    type: String(item.module) === "database" ? "数据权限" : "操作权限",
    status: Number(item.enabled) ? "enabled" : "disabled",
  }))[0];
  return permission;
}

export function setPermissionRoleStatus(roleId: string, status: string) {
  getRole(roleId);
  run("UPDATE roles SET status = ?, updated_at = ? WHERE id = ?", [status, nowIso(), roleId]);
  const overview = permissionOverview();
  return overview.roles.find((role) => role.id === roleId);
}

export function listDatabaseConnections() {
  return allRows<DbConnectionRow>("SELECT * FROM database_connections ORDER BY name").map(databaseConnectionDto);
}

export function databaseStats() {
  const connections = listDatabaseConnections();
  const today = nowIso().slice(0, 10);
  return {
    totalConnections: connections.length,
    onlineConnections: connections.filter((item) => item.status === "online").length,
    totalTables: getCount("database_tables"),
    todayQueries: getScalar("SELECT COUNT(*) AS count FROM database_query_logs WHERE substr(created_at, 1, 10) = ?", [today]),
    errorConnections: connections.filter((item) => item.status === "error" || item.status === "offline").length,
  };
}

export function getDatabaseConnection(id: string) {
  return databaseConnectionDto(requireRow<DbConnectionRow>("SELECT * FROM database_connections WHERE id = ?", [id], "Database connection 不存在"));
}

export function createDatabaseConnection(payload: Record<string, unknown>) {
  const id = stringValue(payload.id) || makeId("db");
  const now = nowIso();
  const type = normalizeDatabaseType(stringValue(payload.type) || "postgresql");
  const passwordSecret = encryptSecret(stringValue(payload.password));
  run(
    `INSERT INTO database_connections (id, name, type, host, port, database_name, username, password_secret, ssl_enabled, pool_size, timeout, status, table_count, field_count, owner, last_sync_at, last_test_at, agent_count, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, requiredString(payload.name, "name 不能为空"), type, requiredString(payload.host, "host 不能为空"), intInRange(payload.port, "port", 1, 65535, type === "mysql" ? 3306 : 5432), requiredString(payload.database ?? payload.databaseName ?? payload.database_name, "database 不能为空"), requiredString(payload.username, "username 不能为空"), passwordSecret, booleanValue(payload.sslEnabled ?? payload.ssl_enabled, false) ? 1 : 0, intInRange(payload.poolSize ?? payload.pool_size, "poolSize", 1, 100, 10), intInRange(payload.timeout, "timeout", 1, 3600, 30), "unknown", 0, 0, stringValue(payload.owner) || "Admin", "", "", 0, stringValue(payload.description), now, now],
  );
  return getDatabaseConnection(id);
}

export function updateDatabaseConnection(id: string, payload: Record<string, unknown>) {
  const existing = requireRow<DbConnectionRow>("SELECT * FROM database_connections WHERE id = ?", [id], "Database connection 不存在");
  const type = normalizeDatabaseType(stringValue(payload.type) || existing.type);
  const passwordSecret = stringValue(payload.password) ? encryptSecret(stringValue(payload.password)) : existing.password_secret;
  run(
    `UPDATE database_connections SET name = ?, type = ?, host = ?, port = ?, database_name = ?, username = ?, password_secret = ?, ssl_enabled = ?, pool_size = ?, timeout = ?, owner = ?, description = ?, updated_at = ? WHERE id = ?`,
    [
      requiredString(payload.name ?? existing.name, "name 不能为空"),
      type,
      requiredString(payload.host ?? existing.host, "host 不能为空"),
      intInRange(payload.port ?? existing.port, "port", 1, 65535, type === "mysql" ? 3306 : 5432),
      requiredString(payload.database ?? payload.databaseName ?? payload.database_name ?? existing.database_name, "database 不能为空"),
      requiredString(payload.username ?? existing.username, "username 不能为空"),
      passwordSecret,
      booleanValue(payload.sslEnabled ?? payload.ssl_enabled, Boolean(existing.ssl_enabled)) ? 1 : 0,
      intInRange(payload.poolSize ?? payload.pool_size ?? existing.pool_size, "poolSize", 1, 100, 10),
      intInRange(payload.timeout ?? existing.timeout, "timeout", 1, 3600, 30),
      stringValue(payload.owner ?? existing.owner) || "Admin",
      stringValue(payload.description ?? existing.description),
      nowIso(),
      id,
    ],
  );
  return getDatabaseConnection(id);
}

export function deleteDatabaseConnection(id: string) {
  getDatabaseConnection(id);
  run("DELETE FROM database_tables WHERE connection_id = ?", [id]);
  run("DELETE FROM database_columns WHERE connection_id = ?", [id]);
  run("DELETE FROM database_query_logs WHERE connection_id = ?", [id]);
  run("DELETE FROM database_sync_logs WHERE connection_id = ?", [id]);
  run("DELETE FROM database_connections WHERE id = ?", [id]);
  return { success: true };
}

export async function testDatabaseConnection(input: string | Record<string, unknown>) {
  const id = typeof input === "string" ? input : stringValue(input.id ?? input.connectionId);
  try {
    const config = id ? storedDatabaseConfig(databaseConnectionRow(id)) : payloadDatabaseConfig(input as Record<string, unknown>);
    const result = await testRemoteConnection(config);
    if (id) {
      run("UPDATE database_connections SET status = ?, last_test_at = ?, updated_at = ? WHERE id = ?", ["online", nowIso(), nowIso(), id]);
    }
    return {
      success: true,
      latency: result.latency,
      message: "连接成功",
      database: config.database,
      detectedTables: result.detectedTables,
    };
  } catch (error) {
    if (id) {
      run("UPDATE database_connections SET status = ?, last_test_at = ?, updated_at = ? WHERE id = ?", ["error", nowIso(), nowIso(), id]);
    }
    return {
      success: false,
      errorCode: "CONNECTION_ERROR",
      message: error instanceof Error ? error.message : "数据库连接失败",
    };
  }
}

export async function syncDatabaseSchema(id: string) {
  const connectionRow = databaseConnectionRow(id);
  const connection = databaseConnectionDto(connectionRow);
  const started = Date.now();
  const syncedAt = nowIso();
  try {
    const remote = await readRemoteSchema(storedDatabaseConfig(connectionRow));
    const columnsByTable = new Map<string, typeof remote.columns>();
    for (const column of remote.columns) {
      const key = `${column.tableSchema}.${column.tableName}`;
      columnsByTable.set(key, [...(columnsByTable.get(key) ?? []), column]);
    }

    run("DELETE FROM database_tables WHERE connection_id = ?", [id]);
    run("DELETE FROM database_columns WHERE connection_id = ?", [id]);

    for (const table of remote.tables) {
      const key = `${table.tableSchema}.${table.tableName}`;
      const tableColumns = columnsByTable.get(key) ?? [];
      const primaryKey = tableColumns.filter((column) => column.isPrimaryKey).map((column) => column.name).join(", ");
      const sensitiveLevel = tableSensitiveLevel(tableColumns.map((column) => column.name));
      run(
        `INSERT INTO database_tables (id, connection_id, table_schema, table_name, comment, row_count, field_count, primary_key, sensitive_level, agent_access, last_sync_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [makeId("dbt"), id, table.tableSchema, table.tableName, table.comment, table.rowCount, tableColumns.length, primaryKey, sensitiveLevel, "allowed", syncedAt],
      );
      for (const column of tableColumns) {
        const sensitive = isSensitiveColumn(column.name, column.comment);
        run(
          `INSERT INTO database_columns (id, connection_id, table_schema, table_name, column_name, data_type, comment, is_primary_key, is_indexed, is_sensitive, is_masked, queryable)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            makeId("dbc"),
            id,
            column.tableSchema,
            column.tableName,
            column.name,
            column.type,
            column.comment,
            column.isPrimaryKey ? 1 : 0,
            column.isIndexed ? 1 : 0,
            sensitive ? 1 : 0,
            sensitive ? 1 : 0,
            1,
          ],
        );
      }
    }

    const duration = Date.now() - started;
    run("UPDATE database_connections SET status = ?, table_count = ?, field_count = ?, last_sync_at = ?, updated_at = ? WHERE id = ?", ["online", remote.tables.length, remote.columns.length, syncedAt, syncedAt, id]);
    insertDatabaseSyncLog(id, connection.name, "success", `同步 ${remote.tables.length} 张表，${remote.columns.length} 个字段`, `${Math.max(1, Math.round(duration / 1000))}s`, syncedAt);
    return { success: true, tableCount: remote.tables.length, fieldCount: remote.columns.length, duration };
  } catch (error) {
    run("UPDATE database_connections SET status = ?, updated_at = ? WHERE id = ?", ["error", nowIso(), id]);
    insertDatabaseSyncLog(id, connection.name, "error", error instanceof Error ? error.message : "schema 同步失败", "0s", nowIso());
    throw error;
  }
}

export function databaseSchema(id: string) {
  getDatabaseConnection(id);
  return allRows<DbTableRow>(
    "SELECT * FROM database_tables WHERE connection_id = ? ORDER BY table_schema, table_name",
    [id],
  ).map(databaseTableDto);
}

export function databaseColumns(id: string, tableName: string) {
  getDatabaseConnection(id);
  const table = databaseTableRow(id, tableName);
  return allRows<DbColumnRow>(
    "SELECT * FROM database_columns WHERE connection_id = ? AND table_schema = ? AND table_name = ? ORDER BY rowid",
    [id, table.table_schema, table.table_name],
  ).map(databaseColumnDto);
}

export async function databasePreview(id: string, tableName: string, limit = 20) {
  const connection = databaseConnectionRow(id);
  const table = databaseTableRow(id, tableName);
  const columns = allRows<DbColumnRow>(
    "SELECT * FROM database_columns WHERE connection_id = ? AND table_schema = ? AND table_name = ? AND queryable = 1 ORDER BY rowid",
    [id, table.table_schema, table.table_name],
  );
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  const result = await previewRemoteTable(
    storedDatabaseConfig(connection),
    table.table_schema,
    table.table_name,
    columns.map((column) => column.column_name),
    safeLimit,
  );
  const publicColumns = columns.map(databaseColumnDto);
  return {
    columns: result.columns,
    rows: result.rows.map((row) => maskRow(row, publicColumns)),
    masked: publicColumns.some((column) => column.isMasked || column.isSensitive),
    limit: safeLimit,
  };
}

export async function executeDatabaseQuery(payload: Record<string, unknown>) {
  const connectionId = requiredString(payload.connectionId ?? payload.connection_id, "connectionId 不能为空");
  const sql = requiredString(payload.sql, "SQL 不能为空");
  const connection = databaseConnectionRow(connectionId);
  const knownColumns = allRows<DbColumnRow>("SELECT * FROM database_columns WHERE connection_id = ?", [connectionId]).map(databaseColumnDto);
  try {
    const result = await executeReadonlySql(storedDatabaseConfig(connection), sql, 1000);
    const rows = result.rows.map((row) => maskRow(row, knownColumns));
    insertDatabaseQueryLog(connectionId, sql, "success", result.duration, rows.length, "");
    return {
      success: true,
      duration: result.duration,
      rowCount: rows.length,
      columns: result.columns,
      rows,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SQL 查询失败";
    insertDatabaseQueryLog(connectionId, sql, "failed", 0, 0, message);
    return { success: false, duration: 0, rowCount: 0, columns: [], rows: [], message };
  }
}

export function databaseSyncLogs() {
  return allRows<DbSyncLogRow>("SELECT * FROM database_sync_logs ORDER BY time DESC LIMIT 50").map(databaseSyncLogDto);
}

export function agentDatabaseBindings() {
  const bindings = allRows<AgentDatabaseBindingRow>("SELECT * FROM agent_database_bindings ORDER BY agent_name").map(agentDatabaseBindingDto);
  if (bindings.length) return bindings;
  const connectionCount = getCount("database_connections");
  const tableCount = getCount("database_tables");
  return listAgents().slice(0, 4).map((agent) => ({
    agentId: agent.id,
    agentName: agent.name,
    allowedDatabases: connectionCount,
    allowedTables: tableCount,
    sensitivePolicy: "auto_mask",
    maxRows: 1000,
    sqlAllowed: true,
    writeAllowed: false,
    approvalRequired: true,
  }));
}

export function saveAgentDatabaseBindings(payload: Record<string, unknown>) {
  const bindings = Array.isArray(payload.bindings) ? payload.bindings : [];
  run("DELETE FROM agent_database_bindings");
  const updatedAt = nowIso();
  for (const item of bindings) {
    if (!isRecord(item)) continue;
    run(
      `INSERT INTO agent_database_bindings (id, agent_id, agent_name, connection_id, allowed_databases, allowed_tables, sensitive_policy, max_rows, sql_allowed, write_allowed, approval_required, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        makeId("adb"),
        requiredString(item.agentId ?? item.agent_id, "agentId 不能为空"),
        requiredString(item.agentName ?? item.agent_name, "agentName 不能为空"),
        stringValue(item.connectionId ?? item.connection_id),
        numberValue(item.allowedDatabases ?? item.allowed_databases, 0),
        numberValue(item.allowedTables ?? item.allowed_tables, 0),
        stringValue(item.sensitivePolicy ?? item.sensitive_policy) || "auto_mask",
        numberValue(item.maxRows ?? item.max_rows, 1000),
        booleanValue(item.sqlAllowed ?? item.sql_allowed, true) ? 1 : 0,
        booleanValue(item.writeAllowed ?? item.write_allowed, false) ? 1 : 0,
        booleanValue(item.approvalRequired ?? item.approval_required, true) ? 1 : 0,
        updatedAt,
      ],
    );
  }
  return agentDatabaseBindings();
}

export function bootstrapDatabaseConnectionFromEnv() {
  const databaseUrl = process.env.FILL_AGENT_DATABASE_URL?.trim();
  if (!databaseUrl) return null;
  const payload = databasePayloadFromUrl(databaseUrl);
  const existing = getRow<DbConnectionRow>(
    "SELECT * FROM database_connections WHERE type = ? AND host = ? AND port = ? AND database_name = ? AND username = ?",
    [payload.type, payload.host, payload.port, payload.database, payload.username],
  );
  if (existing) {
    return updateDatabaseConnection(existing.id, payload);
  }
  return createDatabaseConnection({
    ...payload,
    id: stringValue(process.env.FILL_AGENT_DATABASE_ID) || "db_aagent_center",
  });
}

function agentDto(row: AgentRow) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    description: row.description,
    capabilityTags: parseJson<string[]>(row.capabilities_json, []),
    capabilities: parseJson<string[]>(row.capabilities_json, []),
    tools: parseJson<string[]>(row.tools_json, []),
    reliability: row.reliability,
    avgLatency: row.avg_latency,
    costLevel: row.cost_level,
    color: row.color,
  };
}

function workflowDto(row: Row) {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ""),
    status: String(row.status ?? "draft"),
    owner: String(row.owner ?? "Admin"),
    nodes_json: parseJson(String(row.nodes_json ?? "[]"), []),
    edges_json: parseJson(String(row.edges_json ?? "[]"), []),
    nodes: parseJson(String(row.nodes_json ?? "[]"), []),
    edges: parseJson(String(row.edges_json ?? "[]"), []),
  };
}

function runRecordDto(row: RunRow) {
  return {
    id: row.id,
    taskName: row.task_name,
    workflow: row.workflow_name,
    workflowId: row.workflow_id,
    initiator: row.initiator,
    status: row.status,
    startTime: row.start_time,
    endTime: row.end_time,
    duration: row.duration,
    agentCount: row.agent_count,
  };
}

function runDetailDto(row: RunRow) {
  return {
    ...runRecordDto(row),
    inputSummary: row.input_summary,
    outputSummary: row.output_summary,
    metadata: parseJson(row.metadata_json, {}),
    logs: listRunSteps(row.id).flatMap((step) => step.logs),
    timeline: listRunSteps(row.id),
  };
}

function stepDto(row: StepRow) {
  return {
    id: row.id,
    runId: row.run_id,
    agent: row.agent,
    description: row.description,
    time: row.time,
    duration: row.duration,
    status: row.status,
    orderIndex: row.order_index,
    logs: parseJson<string[]>(row.logs_json, []),
    toolCalls: parseJson(row.tool_calls_json, []),
  };
}

function toolDto(row: ToolRow) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    status: row.status,
    description: row.description,
    endpoint: row.endpoint,
    permissions: parseJson<string[]>(row.permissions_json, []),
    config: parseJson(row.config_json, {}),
  };
}

function documentDto(row: DocumentRow) {
  return {
    id: row.id,
    folderId: row.folder_id,
    name: row.name,
    type: row.type,
    category: row.category,
    size: row.size,
    uploader: row.uploader,
    updatedAt: row.updated_at_label,
    status: row.status,
    uploadedAt: row.uploaded_at,
    lastUpdatedAt: row.last_updated_at,
    permissions: parseJson<string[]>(row.permissions_json, []),
    agents: parseJson<string[]>(row.agents_json, []),
    tags: parseJson<string[]>(row.tags_json, []),
    summary: row.summary,
    downloadUrl: row.storage_path ? `/uploads/${row.storage_path}` : undefined,
  };
}

function roleDto(row: RoleRow) {
  return { id: row.id, name: row.name, description: row.description, status: row.status, memberCount: row.member_count };
}

function databaseConnectionDto(row: DbConnectionRow) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    host: row.host,
    port: row.port,
    database: row.database_name,
    username: row.username,
    sslEnabled: Boolean(row.ssl_enabled),
    poolSize: row.pool_size,
    timeout: row.timeout,
    status: row.status,
    tableCount: row.table_count,
    fieldCount: row.field_count,
    owner: row.owner,
    lastSyncAt: row.last_sync_at,
    lastTestAt: row.last_test_at,
    agentCount: row.agent_count,
    description: row.description,
  };
}

function databaseTableDto(row: DbTableRow) {
  return {
    tableName: row.table_name,
    tableSchema: row.table_schema,
    comment: row.comment,
    rowCount: Number(row.row_count),
    fieldCount: Number(row.field_count),
    primaryKey: row.primary_key,
    lastSyncAt: row.last_sync_at,
    agentAccess: row.agent_access,
    sensitiveLevel: row.sensitive_level,
  };
}

function databaseColumnDto(row: DbColumnRow) {
  return {
    name: row.column_name,
    type: row.data_type,
    comment: row.comment,
    isPrimaryKey: Boolean(row.is_primary_key),
    isIndexed: Boolean(row.is_indexed),
    isSensitive: Boolean(row.is_sensitive),
    isMasked: Boolean(row.is_masked),
    queryable: Boolean(row.queryable),
  };
}

function databaseSyncLogDto(row: DbSyncLogRow) {
  return {
    id: row.id,
    time: row.time,
    databaseName: row.database_name,
    type: row.type,
    status: row.status,
    detail: row.detail,
    duration: row.duration,
    operator: row.operator,
  };
}

function agentDatabaseBindingDto(row: AgentDatabaseBindingRow) {
  return {
    agentId: row.agent_id,
    agentName: row.agent_name,
    connectionId: row.connection_id,
    allowedDatabases: Number(row.allowed_databases),
    allowedTables: Number(row.allowed_tables),
    sensitivePolicy: row.sensitive_policy,
    maxRows: Number(row.max_rows),
    sqlAllowed: Boolean(row.sql_allowed),
    writeAllowed: Boolean(row.write_allowed),
    approvalRequired: Boolean(row.approval_required),
  };
}

function knowledgeFolderId(value: unknown, category: string) {
  const provided = stringValue(value);
  if (provided) return provided;
  const existing = getRow<FolderRow>("SELECT * FROM knowledge_folders WHERE name = ?", [category]);
  if (existing) return existing.id;
  const id = makeId("folder");
  const now = nowIso();
  run("INSERT INTO knowledge_folders (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)", [id, category, now, now]);
  return id;
}

function databaseConnectionRow(id: string) {
  return requireRow<DbConnectionRow>("SELECT * FROM database_connections WHERE id = ?", [id], "Database connection 不存在");
}

function databaseTableRow(connectionId: string, tableName: string) {
  return requireRow<DbTableRow>(
    "SELECT * FROM database_tables WHERE connection_id = ? AND (table_name = ? OR table_schema || '.' || table_name = ?) LIMIT 1",
    [connectionId, tableName, tableName],
    "表结构不存在，请先同步 schema",
  );
}

function storedDatabaseConfig(row: DbConnectionRow): StoredDatabaseConfig {
  const type = normalizeDatabaseType(row.type);
  if (!supportsRemoteConnection(type)) {
    throw new Error("当前真实数据库连接优先支持 PostgreSQL，MySQL 配置可保存但暂不能执行同步和查询");
  }
  return {
    id: row.id,
    type,
    host: row.host,
    port: Number(row.port),
    database: row.database_name,
    username: row.username,
    password: decryptSecret(row.password_secret),
    sslEnabled: Boolean(row.ssl_enabled),
    poolSize: Number(row.pool_size || 10),
    timeout: Number(row.timeout || 30),
  };
}

function payloadDatabaseConfig(payload: Record<string, unknown>): StoredDatabaseConfig {
  const type = normalizeDatabaseType(stringValue(payload.type) || "postgresql");
  return {
    type,
    host: requiredString(payload.host, "host 不能为空"),
    port: numberValue(payload.port, type === "mysql" ? 3306 : 5432),
    database: requiredString(payload.database ?? payload.databaseName ?? payload.database_name, "database 不能为空"),
    username: requiredString(payload.username, "username 不能为空"),
    password: stringValue(payload.password),
    sslEnabled: booleanValue(payload.sslEnabled ?? payload.ssl_enabled, false),
    poolSize: numberValue(payload.poolSize ?? payload.pool_size, 10),
    timeout: numberValue(payload.timeout, 30),
  };
}

function insertDatabaseSyncLog(connectionId: string, databaseName: string, status: string, detail: string, duration: string, time: string) {
  run(
    `INSERT INTO database_sync_logs (id, connection_id, time, database_name, type, status, detail, duration, operator)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [makeId("log"), connectionId, time, databaseName, "Schema Sync", status, detail, duration, "System"],
  );
}

function insertDatabaseQueryLog(connectionId: string, sql: string, status: string, duration: number, rowCount: number, errorMessage: string) {
  run(
    `INSERT INTO database_query_logs (id, connection_id, sql_text, operator, agent_id, status, duration, row_count, error_message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [makeId("qry"), connectionId, sql, "Admin", "", status, duration, rowCount, errorMessage, nowIso()],
  );
}

function normalizeDatabaseType(type: string) {
  const normalized = type.toLowerCase();
  if (normalized === "postgres") return "postgresql";
  if (normalized === "postgresql" || normalized === "mysql") return normalized;
  throw new Error("数据库类型必须是 postgresql 或 mysql");
}

function databasePayloadFromUrl(databaseUrl: string) {
  const parsed = new URL(databaseUrl);
  const type = normalizeDatabaseType(parsed.protocol.replace(":", ""));
  return {
    name: process.env.FILL_AGENT_DATABASE_NAME || parsed.pathname.replace(/^\//, "") || "PostgreSQL 数据库",
    type,
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : type === "mysql" ? 3306 : 5432,
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    username: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password || process.env.FILL_AGENT_POSTGRES_PASSWORD || ""),
    sslEnabled: parsed.searchParams.get("sslmode") === "require",
    poolSize: Number(process.env.DB_POOL_SIZE || 10),
    timeout: Number(process.env.DB_TIMEOUT_SECONDS || 30),
    description: "通过 FILL_AGENT_DATABASE_URL 自动注册的真实 PostgreSQL 数据源",
  };
}

function encryptSecret(secret: string) {
  if (!secret) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

function decryptSecret(secret: string) {
  if (!secret || secret === "stored-in-backend") return "";
  if (!secret.startsWith("enc:v1:")) return secret;
  try {
    const [, , ivValue, tagValue, encryptedValue] = secret.split(":");
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}

function encryptionKey() {
  return createHash("sha256").update(process.env.DB_ENCRYPTION_KEY || "agent-dispatch-center-local-key").digest();
}

function tableSensitiveLevel(columnNames: string[]) {
  if (columnNames.some((name) => /\b(password|secret|token|id_card|identity|ssn|bank|card)\b/i.test(name))) {
    return "high";
  }
  if (columnNames.some((name) => isSensitiveColumn(name, ""))) {
    return "medium";
  }
  return "low";
}

function isSensitiveColumn(name: string, comment: string) {
  const value = `${name} ${comment}`.toLowerCase();
  return /(phone|mobile|tel|email|mail|id_card|identity|ssn|bank|card|password|secret|token|手机号|电话|邮箱|身份证|银行卡|密码)/i.test(value);
}

function maskRow(row: Record<string, unknown>, columns: Array<{ name: string; isSensitive: boolean; isMasked: boolean }>) {
  const masked: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const column = columns.find((item) => item.name.toLowerCase() === key.toLowerCase());
    masked[key] = column?.isSensitive || column?.isMasked || isSensitiveColumn(key, "") ? maskValue(value, key) : value;
  }
  return masked;
}

function maskValue(value: unknown, columnName: string) {
  if (value === null || value === undefined) return value;
  const text = String(value);
  if (!text) return text;
  if (/@/.test(text)) {
    const [name, domain] = text.split("@");
    return `${name.slice(0, 2)}***@${domain || ""}`;
  }
  const digits = text.replace(/\D/g, "");
  if (/phone|mobile|tel|手机号|电话/i.test(columnName) && digits.length >= 7) {
    return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
  }
  if (/bank|card|银行卡/i.test(columnName) && digits.length >= 8) {
    return `${digits.slice(0, 4)} **** **** ${digits.slice(-4)}`;
  }
  if (/id_card|identity|ssn|身份证/i.test(columnName) && digits.length >= 8) {
    return `${digits.slice(0, 3)}***********${digits.slice(-4)}`;
  }
  if (text.length <= 4) return "***";
  return `${text.slice(0, 2)}***${text.slice(-2)}`;
}

function getCount(table: string) {
  return getScalar(`SELECT COUNT(*) AS count FROM ${table}`);
}

function getScalar(sql: string, params: unknown[] = []) {
  const row = getRow<{ count: number }>(sql, params);
  return Number(row?.count ?? 0);
}

function requireRow<T extends Row>(sql: string, params: unknown[], message: string): T {
  const row = getRow<T>(sql, params);
  if (!row) throw new NotFoundError(message);
  return row;
}

function stringValue(value: unknown) {
  return value == null ? "" : String(value);
}

function requiredString(value: unknown, message: string) {
  const text = stringValue(value).trim();
  if (!text) throw new Error(message);
  return text;
}

function numberValue(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// 整数范围校验：空值回退默认值；非整数或越界抛错（被映射为 HTTP 400），防止负数/超大值写入。
function intInRange(value: unknown, field: string, min: number, max: number, fallback: number) {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`${field} 必须是整数`);
  if (parsed < min || parsed > max) throw new Error(`${field} 必须在 ${min}-${max} 之间`);
  return parsed;
}

function booleanValue(value: unknown, fallback: boolean) {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function arrayValue(...values: unknown[]) {
  for (const value of values) {
    if (Array.isArray(value)) return value.map((item) => String(item));
  }
  return [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
