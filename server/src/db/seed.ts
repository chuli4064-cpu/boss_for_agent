import { fileURLToPath } from "node:url";
import { initSchema } from "./schema.ts";
import { jsonString, makeId, nowIso, run } from "./index.ts";

type SeedRunStatus = "已完成" | "运行中" | "排队中" | "失败" | "已取消";

const now = nowIso();

const agents = [
  ["agent_planner_001", "Planner Agent", "planner", "Online", "任务规划与拆解，生成可执行的分步计划", ["Planning", "Decomposition", "Scheduling"], ["TaskDB", "Calendar", "WebSearch"], "98.7%", "1.42s", "Low", "blue"],
  ["agent_search_002", "Search Agent", "search", "Online", "信息检索与知识发现，支持网页和论文源", ["Web Search", "Knowledge", "Rerank"], ["Bing", "ArXiv", "PubMed"], "96.3%", "1.85s", "Low", "blue"],
  ["agent_analysis_003", "Analysis Agent", "analysis", "Running", "数据分析与洞察生成，输出结构化结论", ["Data Analysis", "Visualization", "Stats"], ["Python", "Pandas", "Matplotlib"], "95.1%", "2.31s", "Medium", "emerald"],
  ["agent_writer_004", "Writer Agent", "writer", "Online", "内容生成与文案撰写，适合报告和公告", ["Generation", "Editing", "Summarization"], ["LLM", "ToneCheck", "Citation"], "97.2%", "1.36s", "Low", "purple"],
  ["agent_reviewer_005", "Reviewer Agent", "reviewer", "Review", "内容审核与质量评估，拦截风险输出", ["Review", "QA", "Compliance"], ["PolicyDB", "RuleEngine", "LLM"], "94.4%", "2.12s", "Medium", "amber"],
  ["agent_coding_006", "Coding Agent", "developer", "Running", "代码生成与自动化实现，支持调试和重构", ["Code Gen", "Refactor", "Debug"], ["Git", "Code Interpreter", "Docs"], "93.6%", "3.28s", "High", "cyan"],
  ["agent_tool_007", "Tool Agent", "tool", "Online", "工具调用与流程执行，负责外部动作", ["Tool Use", "Integration", "Automation"], ["HTTP", "DB", "APIs"], "97.8%", "1.09s", "Low", "blue"],
  ["agent_memory_008", "Memory Agent", "memory", "Offline", "记忆管理与上下文存储，支撑长期任务", ["Memory", "Recall", "Context"], ["VectorDB", "Redis", "Storage"], "92.1%", "2.88s", "Medium", "purple"],
] as const;

const workflows = [
  ["workflow_market_research", "Market Research Flow", "市场调研报告生成工作流", "published"],
  ["workflow_competitor", "Competitor Analysis", "竞品分析任务工作流", "published"],
  ["workflow_rag", "RAG Enhance Flow", "知识库问答增强工作流", "draft"],
] as const;

const runNames = [
  "市场调研报告生成",
  "竞品分析任务",
  "产品文档撰写",
  "用户反馈分析",
  "技术方案生成",
  "数据报表生成",
  "行业趋势洞察",
  "客户画像构建",
  "合同审核助手",
  "知识库问答增强",
  "销售线索清洗",
  "招聘简历筛选",
  "项目风险评估",
  "会议纪要生成",
  "客服问题归因",
  "预算执行分析",
  "版本发布检查",
  "研发周报汇总",
  "供应商资料核验",
  "培训材料生成",
];

const tools = [
  ["tool_web_search", "Web Search", "Search", "online", "网页检索工具", "/tools/search", ["tool.search"]],
  ["tool_sql_readonly", "Readonly SQL", "Database", "online", "只读 SQL 查询工具", "/tools/sql", ["database.query"]],
  ["tool_file_reader", "File Reader", "Knowledge", "online", "知识库文件读取工具", "/tools/files", ["knowledge.read"]],
  ["tool_report_writer", "Report Writer", "LLM", "online", "结构化报告生成工具", "/tools/report", ["llm.generate"]],
  ["tool_policy_check", "Policy Check", "Security", "online", "权限和合规检查工具", "/tools/policy", ["policy.check"]],
  ["tool_http_request", "HTTP Request", "Integration", "maintenance", "内部 HTTP 调用工具", "/tools/http", ["http.call"]],
  ["tool_vector_search", "Vector Search", "Knowledge", "online", "向量检索工具", "/tools/vector", ["vector.search"]],
  ["tool_notification", "Notification", "Ops", "offline", "通知发送工具", "/tools/notify", ["notify.send"]],
] as const;

const folders = ["全部资料", "公司制度", "项目资料", "产品文档", "技术文档", "合同资料", "培训资料", "会议纪要", "市场资料", "财务资料"];
const documentNames = [
  ["doc_company_handbook", "企业介绍手册.pdf", "PDF", "公司制度"],
  ["doc_project_requirement", "项目需求说明书.docx", "Word", "项目资料"],
  ["doc_product_list", "产品功能清单.xlsx", "Excel", "产品文档"],
  ["doc_training", "员工培训资料.pptx", "PPT", "培训资料"],
  ["doc_contract_template", "合同模板汇总.docx", "Word", "合同资料"],
  ["doc_review_meeting", "会议纪要_产品评审.pdf", "PDF", "会议纪要"],
  ["doc_market_report", "市场调研报告.pdf", "PDF", "市场资料"],
  ["doc_finance_rule", "财务报销规范.docx", "Word", "财务资料"],
  ["doc_tech_template", "技术方案模板.docx", "Word", "技术文档"],
  ["doc_customer_sheet", "客户信息统计表.xlsx", "Excel", "项目资料"],
] as const;

const roles = [
  ["super_admin", "超级管理员", "拥有平台全部管理权限", 3],
  ["ops_admin", "运营管理员", "负责 Agent 和运行管理", 8],
  ["knowledge_admin", "知识库管理员", "负责资料和文件夹管理", 5],
  ["workflow_admin", "工作流管理员", "负责编排画布和发布", 6],
  ["security_auditor", "安全审计员", "查看审计和权限配置", 4],
  ["developer", "开发者", "接入工具和调试 API", 12],
  ["business_user", "业务用户", "创建任务和查看结果", 36],
  ["guest", "访客", "只读访问基础页面", 18],
] as const;

const databaseConnections = [
  ["db_crm", "CRM 业务库", "postgresql", "127.0.0.1", 5432, "crm", "readonly_crm", "online", 42, 320],
  ["db_sales", "销售分析库", "postgresql", "127.0.0.1", 5432, "sales", "readonly_sales", "online", 36, 280],
  ["db_hr", "人事数据源", "mysql", "10.0.1.24", 3306, "hr", "readonly_hr", "unknown", 28, 210],
  ["db_finance", "财务报表库", "mysql", "10.0.1.26", 3306, "finance", "readonly_finance", "online", 31, 260],
  ["db_logs", "操作日志库", "postgresql", "127.0.0.1", 5432, "audit_logs", "readonly_logs", "offline", 12, 96],
] as const;

export function seedDatabase() {
  initSchema();
  for (const table of [
    "agent_database_bindings",
    "database_sync_logs",
    "database_query_logs",
    "database_columns",
    "database_tables",
    "role_permissions",
    "roles",
    "database_connections",
    "knowledge_documents",
    "knowledge_folders",
    "tools",
    "run_steps",
    "runs",
    "workflows",
    "agents",
  ]) {
    run(`DELETE FROM ${table}`);
  }

  for (const item of agents) {
    run(
      `INSERT INTO agents (id, name, type, status, description, capabilities_json, tools_json, reliability, avg_latency, cost_level, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item[0], item[1], item[2], item[3], item[4], jsonString(item[5]), jsonString(item[6]), item[7], item[8], item[9], item[10], now, now],
    );
  }

  for (const item of workflows) {
    const nodes = [
      { id: "user", type: "input", x: 260, y: 60 },
      { id: "planner", type: "agent", agentId: "agent_planner_001", x: 260, y: 160 },
      { id: "writer", type: "agent", agentId: "agent_writer_004", x: 260, y: 300 },
    ];
    const edges = [{ id: "edge_user_planner", source: "user", target: "planner" }, { id: "edge_planner_writer", source: "planner", target: "writer" }];
    run(
      `INSERT INTO workflows (id, name, description, status, owner, nodes_json, edges_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item[0], item[1], item[2], item[3], "Admin", jsonString(nodes), jsonString(edges), now, now],
    );
  }

  runNames.forEach((taskName, index) => {
    const workflow = workflows[index % workflows.length];
    const status = runStatus(index);
    const runId = `run_20250618_${String(index + 1).padStart(3, "0")}`;
    const startTime = status === "排队中" ? "-" : `2026-06-18 ${String(9 + Math.floor(index / 4)).padStart(2, "0")}:${String((index * 7) % 60).padStart(2, "0")}:03`;
    const endTime = status === "运行中" || status === "排队中" ? "-" : `2026-06-18 ${String(9 + Math.floor(index / 4)).padStart(2, "0")}:${String(((index * 7) + 2) % 60).padStart(2, "0")}:37`;
    run(
      `INSERT INTO runs (id, task_name, workflow_id, workflow_name, initiator, status, start_time, end_time, duration, agent_count, input_summary, output_summary, metadata_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        runId,
        taskName,
        workflow[0],
        workflow[1],
        index % 4 === 0 ? "Admin" : ["张三", "李四", "王五"][index % 3],
        status,
        startTime,
        endTime,
        status === "排队中" ? "-" : `${1 + (index % 4)}m ${String(18 + index).padStart(2, "0")}s`,
        3 + (index % 4),
        `${taskName} 的输入参数和工作流配置已持久化。`,
        status === "失败" ? "运行中断，未生成完整结果。" : `${taskName} 已生成结构化运行结果。`,
        jsonString({ priority: index % 3 === 0 ? "高" : "普通", environment: "production", trigger: index % 2 === 0 ? "手动创建" : "工作流触发", traceId: `trace_${runId}` }),
        now,
        now,
      ],
    );
    seedSteps(runId, status);
  });

  for (const item of tools) {
    run(
      `INSERT INTO tools (id, name, category, status, description, endpoint, permissions_json, config_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item[0], item[1], item[2], item[3], item[4], item[5], jsonString(item[6]), jsonString({ timeout: 30, retry: 1 }), now, now],
    );
  }

  folders.forEach((name, index) => {
    run("INSERT INTO knowledge_folders (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)", [folderId(name, index), name, now, now]);
  });

  documentNames.forEach((item, index) => {
    run(
      `INSERT INTO knowledge_documents (id, folder_id, name, type, category, size, uploader, updated_at_label, status, uploaded_at, last_updated_at, permissions_json, agents_json, tags_json, summary, storage_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item[0],
        folderId(item[3], folders.indexOf(item[3])),
        item[1],
        item[2],
        item[3],
        `${(0.8 + index * 0.7).toFixed(1)}MB`,
        index % 2 === 0 ? "Admin" : "李工",
        index === 0 ? "今天 10:24" : `${index} 天前`,
        index === 5 ? "处理中" : index === 2 ? "未索引" : "已索引",
        `2026-06-${String(18 - index).padStart(2, "0")} 10:24`,
        `2026-06-${String(18 - index).padStart(2, "0")} 10:24`,
        jsonString(["管理员", "产品团队"]),
        jsonString(["Search Agent", "Analysis Agent"]),
        jsonString([item[3], "MVP", "可检索"]),
        `${item[1]} 的摘要已保存到 SQLite，可被 Agent Dispatch Center 读取。`,
        "",
        now,
        now,
      ],
    );
  });

  for (const item of roles) {
    run(
      "INSERT INTO roles (id, name, description, status, member_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [item[0], item[1], item[2], item[0] === "guest" ? "disabled" : "enabled", item[3], now, now],
    );
    for (const permission of ["dashboard.view", "agents.manage", "runs.view", "knowledge.manage", "database.query"]) {
      run(
        "INSERT INTO role_permissions (id, role_id, permission_key, label, module, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [makeId("perm"), item[0], permission, permission, permission.split(".")[0], item[0] === "guest" && permission.includes("manage") ? 0 : 1, now],
      );
    }
  }

  for (const item of databaseConnections) {
    run(
      `INSERT INTO database_connections (id, name, type, host, port, database_name, username, password_secret, ssl_enabled, pool_size, timeout, status, table_count, field_count, owner, last_sync_at, last_test_at, agent_count, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item[0], item[1], item[2], item[3], item[4], item[5], item[6], "stored-in-backend", 0, 10, 30, item[7], item[8], item[9], "Admin", now, now, 2, "SQLite MVP 种子连接", now, now],
    );
  }

  agents.slice(0, 5).forEach((agent, index) => {
    run(
      `INSERT INTO agent_database_bindings (id, agent_id, agent_name, connection_id, allowed_databases, allowed_tables, sensitive_policy, max_rows, sql_allowed, write_allowed, approval_required, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        makeId("adb"),
        agent[0],
        agent[1],
        databaseConnections[index % databaseConnections.length][0],
        1 + (index % 3),
        12 + index * 4,
        "auto_mask",
        1000,
        1,
        0,
        index % 2 === 0 ? 1 : 0,
        now,
      ],
    );
  });
}

function runStatus(index: number): SeedRunStatus {
  const statuses: SeedRunStatus[] = ["已完成", "已完成", "运行中", "排队中", "失败", "已取消"];
  return statuses[index % statuses.length];
}

function seedSteps(runId: string, status: SeedRunStatus) {
  const agentsForSteps = ["Planner Agent", "Search Agent", "Analysis Agent", "Writer Agent", "Reviewer Agent"];
  agentsForSteps.forEach((agent, index) => {
    const stepStatus = stepStatusForRun(status, index);
    run(
      `INSERT INTO run_steps (id, run_id, agent, description, time, duration, status, order_index, logs_json, tool_calls_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${runId}_step_${index + 1}`,
        runId,
        agent,
        ["任务规划与拆解", "信息检索与收集", "数据分析与洞察", "内容撰写与生成", "内容审核与优化"][index],
        index === 0 ? "10:21:03" : `10:2${index}:15`,
        stepStatus === "等待中" ? "-" : `${12 + index * 8}s`,
        stepStatus,
        index + 1,
        jsonString([`${agent} 已写入 SQLite run_steps。`]),
        jsonString([{ tool: index === 1 ? "web_search" : "internal_step", status: stepStatus }]),
        now,
      ],
    );
  });
}

function stepStatusForRun(status: SeedRunStatus, index: number) {
  if (status === "失败" && index === 2) return "失败";
  if (status === "运行中" && index >= 3) return "等待中";
  if (status === "排队中") return index === 0 ? "等待中" : "等待中";
  if (status === "已取消" && index >= 2) return "等待中";
  return index === 2 && status === "运行中" ? "运行中" : "完成";
}

function folderId(name: string, index: number) {
  if (name === "全部资料") return "all";
  return `folder_${String(index).padStart(2, "0")}`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  seedDatabase();
  console.log("SQLite seed data inserted.");
}
