import type {
  AgentDatabaseBindingDto,
  DatabaseColumnDto,
  DatabaseConnectionDetailDto,
  DatabaseConnectionDto,
  DatabasePreviewDto,
  DatabaseStatsDto,
  DatabaseSyncLogDto,
  DatabaseTableDto,
} from "../types";

export const mockDatabaseStats: DatabaseStatsDto = {
  totalConnections: 3,
  onlineConnections: 2,
  totalTables: 86,
  todayQueries: 426,
  errorConnections: 1,
};

export const mockDatabaseConnections: DatabaseConnectionDto[] = [
  {
    id: "db_001",
    name: "企业业务数据库",
    type: "mysql",
    host: "10.0.23.45",
    port: 3306,
    database: "business_db",
    status: "online",
    tableCount: 58,
    fieldCount: 1284,
    owner: "Admin",
    lastSyncAt: "2026-06-16T10:24:00+08:00",
    agentCount: 2,
    description: "企业核心业务数据源",
  },
  {
    id: "db_002",
    name: "客户分析仓库",
    type: "postgresql",
    host: "10.0.31.12",
    port: 5432,
    database: "analytics",
    status: "online",
    tableCount: 24,
    fieldCount: 640,
    owner: "Data Team",
    lastSyncAt: "2026-06-16T09:40:00+08:00",
    agentCount: 1,
    description: "分析型只读数据仓库",
  },
  {
    id: "db_003",
    name: "旧版 ERP 只读库",
    type: "mysql",
    host: "10.0.18.9",
    port: 3306,
    database: "legacy_erp",
    status: "error",
    tableCount: 4,
    fieldCount: 72,
    owner: "ERP Team",
    lastSyncAt: "2026-06-15T18:12:00+08:00",
    agentCount: 0,
    description: "等待网络白名单恢复",
  },
];

export const mockDatabaseDetails: Record<string, DatabaseConnectionDetailDto> = {
  db_001: {
    ...mockDatabaseConnections[0],
    username: "readonly_user",
    sslEnabled: true,
    poolSize: 20,
    timeout: 30,
    lastTestAt: "2026-06-16T10:24:00+08:00",
    todayQueries: 2136,
    avgLatency: "120ms",
    successRate: 99.2,
  },
  db_002: {
    ...mockDatabaseConnections[1],
    username: "analysis_reader",
    sslEnabled: true,
    poolSize: 12,
    timeout: 20,
    lastTestAt: "2026-06-16T09:41:00+08:00",
    todayQueries: 782,
    avgLatency: "146ms",
    successRate: 98.4,
  },
  db_003: {
    ...mockDatabaseConnections[2],
    username: "erp_reader",
    sslEnabled: false,
    poolSize: 6,
    timeout: 15,
    lastTestAt: "2026-06-15T18:18:00+08:00",
    todayQueries: 0,
    avgLatency: "",
    successRate: null,
  },
};

export const mockDatabaseSchema: Record<string, DatabaseTableDto[]> = {
  db_001: [
    {
      tableName: "customers",
      comment: "客户基础信息表",
      rowCount: 128420,
      fieldCount: 24,
      primaryKey: "customer_id",
      lastSyncAt: "2026-06-16T10:24:00+08:00",
      agentAccess: "allowed",
      sensitiveLevel: "medium",
    },
    {
      tableName: "orders",
      comment: "订单主表",
      rowCount: 88210,
      fieldCount: 31,
      primaryKey: "order_id",
      lastSyncAt: "2026-06-16T10:24:00+08:00",
      agentAccess: "allowed",
      sensitiveLevel: "low",
    },
  ],
  db_002: [
    {
      tableName: "customer_segments",
      comment: "客户分群结果",
      rowCount: 40288,
      fieldCount: 18,
      primaryKey: "segment_id",
      lastSyncAt: "2026-06-16T09:40:00+08:00",
      agentAccess: "allowed",
      sensitiveLevel: "medium",
    },
  ],
  db_003: [],
};

export const mockDatabaseColumns: Record<string, DatabaseColumnDto[]> = {
  "db_001.customers": [
    { name: "customer_id", type: "bigint", comment: "客户ID", isPrimaryKey: true, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "customer_name", type: "varchar(128)", comment: "客户名称", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "phone", type: "varchar(32)", comment: "手机号", isPrimaryKey: false, isIndexed: false, isSensitive: true, isMasked: true, queryable: true },
    { name: "email", type: "varchar(128)", comment: "邮箱", isPrimaryKey: false, isIndexed: false, isSensitive: true, isMasked: true, queryable: true },
    { name: "region", type: "varchar(32)", comment: "区域", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "created_at", type: "datetime", comment: "创建时间", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
  ],
  "db_001.orders": [
    { name: "order_id", type: "bigint", comment: "订单ID", isPrimaryKey: true, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "customer_id", type: "bigint", comment: "客户ID", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "amount", type: "decimal(12,2)", comment: "订单金额", isPrimaryKey: false, isIndexed: false, isSensitive: false, isMasked: false, queryable: true },
  ],
  "db_002.customer_segments": [
    { name: "segment_id", type: "bigint", comment: "分群ID", isPrimaryKey: true, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "customer_id", type: "bigint", comment: "客户ID", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
    { name: "segment_name", type: "varchar(64)", comment: "分群名称", isPrimaryKey: false, isIndexed: true, isSensitive: false, isMasked: false, queryable: true },
  ],
};

export const mockDatabasePreview: Record<string, DatabasePreviewDto> = {
  "db_001.customers": {
    columns: ["customer_id", "customer_name", "phone", "email", "region", "created_at"],
    rows: [
      { customer_id: 10001, customer_name: "上海某科技有限公司", phone: "138****5678", email: "li***@company.com", region: "华东", created_at: "2026-01-12" },
      { customer_id: 10002, customer_name: "北京某制造集团", phone: "139****2211", email: "wa***@company.com", region: "华北", created_at: "2026-02-08" },
    ],
    masked: true,
    limit: 20,
  },
  "db_001.orders": {
    columns: ["order_id", "customer_id", "amount"],
    rows: [
      { order_id: 90001, customer_id: 10001, amount: "12800.00" },
      { order_id: 90002, customer_id: 10002, amount: "6400.00" },
    ],
    masked: false,
    limit: 20,
  },
};

export const mockDatabaseSyncLogs: DatabaseSyncLogDto[] = [
  { id: "log_001", time: "2026-06-16T10:24:00+08:00", databaseName: "企业业务数据库", type: "Schema Sync", status: "success", detail: "同步 58 张表，1,284 个字段", duration: "12s", operator: "System" },
  { id: "log_002", time: "2026-06-16T09:40:00+08:00", databaseName: "客户分析仓库", type: "Schema Sync", status: "success", detail: "同步 24 张表，640 个字段", duration: "8s", operator: "System" },
];

export const mockAgentDatabaseBindings: AgentDatabaseBindingDto[] = [
  { agentId: "agent_analysis", agentName: "Analysis Agent", allowedDatabases: 2, allowedTables: 42, sensitivePolicy: "auto_mask", maxRows: 1000, sqlAllowed: true, writeAllowed: false, approvalRequired: true, allowedTableNames: ["customers", "orders", "customer_segments"] },
  { agentId: "agent_writer", agentName: "Writer Agent", allowedDatabases: 1, allowedTables: 8, sensitivePolicy: "auto_mask", maxRows: 500, sqlAllowed: true, writeAllowed: false, approvalRequired: true, allowedTableNames: ["customer_segments"] },
];
