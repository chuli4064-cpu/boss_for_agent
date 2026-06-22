import { Pool } from "pg";
import type { QueryResultRow } from "pg";

export type DatabaseType = "postgresql" | "postgres" | "mysql";

export interface StoredDatabaseConfig {
  id?: string;
  type: DatabaseType | string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  sslEnabled: boolean;
  poolSize: number;
  timeout: number;
}

export interface RemoteTable {
  tableSchema: string;
  tableName: string;
  comment: string;
  rowCount: number;
}

export interface RemoteColumn {
  tableSchema: string;
  tableName: string;
  name: string;
  type: string;
  comment: string;
  isPrimaryKey: boolean;
  isIndexed: boolean;
}

export interface RemoteQueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  duration: number;
}

const pools = new Map<string, Pool>();

export async function testRemoteConnection(config: StoredDatabaseConfig) {
  const started = Date.now();
  const pool = getPool(config);
  const result = await pool.query<{ count: string }>(`
    SELECT COUNT(*)::text AS count
    FROM information_schema.tables
    WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND table_type = 'BASE TABLE'
  `);
  return {
    latency: Date.now() - started,
    detectedTables: Number(result.rows[0]?.count ?? 0),
  };
}

export async function readRemoteSchema(config: StoredDatabaseConfig) {
  const pool = getPool(config);
  const [tableResult, columnResult] = await Promise.all([
    pool.query<RemoteTableRow>(`
      SELECT
        t.table_schema,
        t.table_name,
        COALESCE(obj_description(cls.oid), '') AS comment,
        COALESCE(stat.n_live_tup, 0)::bigint AS row_count
      FROM information_schema.tables t
      JOIN pg_namespace ns ON ns.nspname = t.table_schema
      JOIN pg_class cls ON cls.relname = t.table_name AND cls.relnamespace = ns.oid
      LEFT JOIN pg_stat_user_tables stat ON stat.relid = cls.oid
      WHERE t.table_schema NOT IN ('pg_catalog', 'information_schema')
        AND t.table_type = 'BASE TABLE'
      ORDER BY t.table_schema, t.table_name
    `),
    pool.query<RemoteColumnRow>(`
      SELECT
        c.table_schema,
        c.table_name,
        c.column_name,
        COALESCE(c.udt_name, c.data_type) AS data_type,
        COALESCE(col_description(cls.oid, att.attnum), '') AS comment,
        CASE WHEN pk.column_name IS NULL THEN false ELSE true END AS is_primary_key,
        CASE WHEN indexed.column_name IS NULL THEN false ELSE true END AS is_indexed
      FROM information_schema.columns c
      JOIN pg_namespace ns ON ns.nspname = c.table_schema
      JOIN pg_class cls ON cls.relname = c.table_name AND cls.relnamespace = ns.oid
      JOIN pg_attribute att ON att.attrelid = cls.oid AND att.attname = c.column_name
      LEFT JOIN (
        SELECT kcu.table_schema, kcu.table_name, kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
          AND tc.table_name = kcu.table_name
        WHERE tc.constraint_type = 'PRIMARY KEY'
      ) pk ON pk.table_schema = c.table_schema
        AND pk.table_name = c.table_name
        AND pk.column_name = c.column_name
      LEFT JOIN (
        SELECT DISTINCT ns.nspname AS table_schema, tbl.relname AS table_name, att.attname AS column_name
        FROM pg_index idx
        JOIN pg_class tbl ON tbl.oid = idx.indrelid
        JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
        JOIN pg_attribute att ON att.attrelid = tbl.oid AND att.attnum = ANY(idx.indkey)
        WHERE ns.nspname NOT IN ('pg_catalog', 'information_schema')
      ) indexed ON indexed.table_schema = c.table_schema
        AND indexed.table_name = c.table_name
        AND indexed.column_name = c.column_name
      WHERE c.table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY c.table_schema, c.table_name, c.ordinal_position
    `),
  ]);

  return {
    tables: tableResult.rows.map((row) => ({
      tableSchema: row.table_schema,
      tableName: row.table_name,
      comment: row.comment,
      rowCount: Number(row.row_count ?? 0),
    })),
    columns: columnResult.rows.map((row) => ({
      tableSchema: row.table_schema,
      tableName: row.table_name,
      name: row.column_name,
      type: row.data_type,
      comment: row.comment,
      isPrimaryKey: row.is_primary_key,
      isIndexed: row.is_indexed,
    })),
  };
}

export async function previewRemoteTable(
  config: StoredDatabaseConfig,
  tableSchema: string,
  tableName: string,
  columns: string[],
  limit: number,
) {
  if (!columns.length) {
    return { columns: [], rows: [], duration: 0 };
  }
  const selectedColumns = columns.map(quoteIdentifier).join(", ");
  const sql = `SELECT ${selectedColumns} FROM ${quoteIdentifier(tableSchema)}.${quoteIdentifier(tableName)} LIMIT $1`;
  return queryRemote(config, sql, [limit]);
}

export async function executeReadonlySql(config: StoredDatabaseConfig, sql: string, maxRows: number) {
  return queryRemote(config, guardReadonlySql(sql, maxRows));
}

export function supportsRemoteConnection(type: string) {
  return type === "postgresql" || type === "postgres";
}

export async function closeRemotePools() {
  const activePools = [...pools.values()];
  pools.clear();
  await Promise.all(activePools.map((pool) => pool.end()));
}

function getPool(config: StoredDatabaseConfig) {
  if (!supportsRemoteConnection(String(config.type))) {
    throw new Error("当前真实连接优先支持 PostgreSQL，MySQL 将在后续扩展");
  }
  const key = [
    config.type,
    config.host,
    config.port,
    config.database,
    config.username,
    config.sslEnabled ? "ssl" : "plain",
  ].join("|");
  const existing = pools.get(key);
  if (existing) return existing;

  const pool = new Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    max: Math.max(1, config.poolSize || 10),
    connectionTimeoutMillis: Math.max(1, config.timeout || 30) * 1000,
    ssl: config.sslEnabled ? { rejectUnauthorized: false } : false,
  });
  pools.set(key, pool);
  return pool;
}

async function queryRemote(config: StoredDatabaseConfig, sql: string, params: unknown[] = []): Promise<RemoteQueryResult> {
  const started = Date.now();
  const result = await getPool(config).query<QueryResultRow>(sql, params);
  return {
    columns: result.fields.map((field) => field.name),
    rows: result.rows.map((row) => normalizeRow(row)),
    duration: Date.now() - started,
  };
}

function guardReadonlySql(sql: string, maxRows: number) {
  const stripped = sql.trim().replace(/;+\s*$/, "");
  if (!stripped) {
    throw new Error("SQL 不能为空");
  }
  if (stripped.includes(";")) {
    throw new Error("禁止执行多语句 SQL");
  }
  if (!/^\s*select\b/i.test(stripped)) {
    throw new Error("只允许执行 SELECT 查询");
  }
  if (/\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|exec|merge|call|copy|do)\b/i.test(stripped)) {
    throw new Error("SQL 包含禁止关键字");
  }
  if (/\bfor\s+update\b/i.test(stripped)) {
    throw new Error("禁止 SELECT FOR UPDATE");
  }
  return `SELECT * FROM (${stripped}) AS readonly_query LIMIT ${Math.max(1, Math.min(maxRows, 1000))}`;
}

function quoteIdentifier(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function normalizeRow(row: QueryResultRow) {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    normalized[key] = value instanceof Date ? value.toISOString() : value;
  }
  return normalized;
}

interface RemoteTableRow extends QueryResultRow {
  table_schema: string;
  table_name: string;
  comment: string;
  row_count: string;
}

interface RemoteColumnRow extends QueryResultRow {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  comment: string;
  is_primary_key: boolean;
  is_indexed: boolean;
}
