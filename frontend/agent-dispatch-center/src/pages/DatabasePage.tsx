import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Database,
  Eye,
  Loader2,
  LockKeyhole,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Table2,
  TerminalSquare,
  Trash2,
  Wifi,
  XCircle,
} from "#lucide";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  createDatabaseConnection,
  deleteDatabaseConnection,
  executeDatabaseQuery,
  getAgentDatabaseBindings,
  getDatabaseConnection,
  getDatabaseSchema,
  getDatabaseStats,
  getDatabaseSyncLogs,
  getTableColumns,
  getTablePreview,
  listDatabaseConnections,
  saveAgentDatabaseBindings,
  syncDatabaseSchema,
  testDatabaseConnection,
  updateDatabaseConnection,
} from "../api/databaseApi";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Tabs } from "../components/ui/Tabs";
import { cn } from "../components/ui/cn";
import {
  mockAgentDatabaseBindings,
  mockDatabaseColumns,
  mockDatabaseConnections,
  mockDatabaseDetails,
  mockDatabasePreview,
  mockDatabaseSchema,
  mockDatabaseStats,
  mockDatabaseSyncLogs,
} from "../data/mockDatabase";
import type {
  AgentDatabaseBindingDto,
  CreateDatabaseConnectionPayload,
  DatabaseColumnDto,
  DatabaseConnectionDetailDto,
  DatabaseConnectionDto,
  DatabasePreviewDto,
  DatabaseQueryResultDto,
  DatabaseStatsDto,
  DatabaseSyncLogDto,
  DatabaseTableDto,
} from "../types";

const tabs = ["表结构", "字段信息", "数据预览", "SQL 查询"] as const;
type DatabaseTab = (typeof tabs)[number];

const defaultForm: CreateDatabaseConnectionPayload = {
  name: "",
  type: "postgresql",
  host: "",
  port: 5432,
  database: "",
  username: "",
  password: "",
  sslEnabled: true,
  poolSize: 10,
  timeout: 30,
  description: "",
};

export function DatabasePage() {
  const [stats, setStats] = useState<DatabaseStatsDto | null>(null);
  const [connections, setConnections] = useState<DatabaseConnectionDto[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<DatabaseConnectionDetailDto | null>(null);
  const [schema, setSchema] = useState<DatabaseTableDto[]>([]);
  const [selectedTable, setSelectedTable] = useState("");
  const [columns, setColumns] = useState<DatabaseColumnDto[]>([]);
  const [preview, setPreview] = useState<DatabasePreviewDto | null>(null);
  const [syncLogs, setSyncLogs] = useState<DatabaseSyncLogDto[]>([]);
  const [bindings, setBindings] = useState<AgentDatabaseBindingDto[]>([]);
  const [activeTab, setActiveTab] = useState<DatabaseTab>("表结构");
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState<CreateDatabaseConnectionPayload>(defaultForm);
  const [sql, setSql] = useState("SELECT customer_id, customer_name, region FROM customers LIMIT 100");
  const [queryResult, setQueryResult] = useState<DatabaseQueryResultDto | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [nextStats, nextConnections, nextLogs, nextBindings] = await Promise.all([
        getDatabaseStats(),
        listDatabaseConnections(),
        getDatabaseSyncLogs(),
        getAgentDatabaseBindings(),
      ]);
      setStats(nextStats);
      setConnections(nextConnections);
      setSyncLogs(nextLogs);
      setBindings(nextBindings);
      setSelectedId((current) => current || nextConnections[0]?.id || "");
      setIsFallback(false);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "数据库接入中心加载失败";
      setError(`${message}。已切换到本地 mock fallback。`);
      setStats(mockDatabaseStats);
      setConnections(mockDatabaseConnections);
      setSyncLogs(mockDatabaseSyncLogs);
      setBindings(mockAgentDatabaseBindings);
      setSelectedId((current) => current || mockDatabaseConnections[0]?.id || "");
      setIsFallback(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadConnection = useCallback(async (connectionId: string) => {
    if (!connectionId) {
      setDetail(null);
      setSchema([]);
      setSelectedTable("");
      return;
    }
    setIsDetailLoading(true);
    setNotice("");
    try {
      if (isFallback) {
        const nextDetail = mockDatabaseDetails[connectionId] ?? null;
        const nextSchema = mockDatabaseSchema[connectionId] ?? [];
        setDetail(nextDetail);
        setSchema(nextSchema);
        setSelectedTable(nextSchema[0]?.tableName || "");
        return;
      }
      const [nextDetail, nextSchema] = await Promise.all([
        getDatabaseConnection(connectionId),
        getDatabaseSchema(connectionId),
      ]);
      setDetail(nextDetail);
      setSchema(nextSchema);
      setSelectedTable(nextSchema[0]?.tableName || "");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "连接详情加载失败");
      setDetail(null);
      setSchema([]);
      setSelectedTable("");
    } finally {
      setIsDetailLoading(false);
    }
  }, [isFallback]);

  const loadTable = useCallback(async (connectionId: string, tableName: string) => {
    if (!connectionId || !tableName) {
      setColumns([]);
      setPreview(null);
      return;
    }
    try {
      if (isFallback) {
        const key = `${connectionId}.${tableName}`;
        setColumns(mockDatabaseColumns[key] ?? []);
        setPreview(mockDatabasePreview[key] ?? { columns: [], rows: [], masked: false, limit: 20 });
        return;
      }
      const [nextColumns, nextPreview] = await Promise.all([
        getTableColumns(connectionId, tableName),
        getTablePreview(connectionId, tableName, 20),
      ]);
      setColumns(nextColumns);
      setPreview(nextPreview);
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "表结构加载失败");
      setColumns([]);
      setPreview(null);
    }
  }, [isFallback]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadConnection(selectedId);
  }, [loadConnection, selectedId]);

  useEffect(() => {
    void loadTable(selectedId, selectedTable);
  }, [loadTable, selectedId, selectedTable]);

  const selectedConnection = useMemo(
    () => connections.find((connection) => connection.id === selectedId) ?? null,
    [connections, selectedId],
  );

  async function handleCreateConnection(event: FormEvent) {
    event.preventDefault();
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        const created: DatabaseConnectionDto = {
          id: `db_local_${Date.now()}`,
          name: form.name || "本地调试连接",
          type: form.type,
          host: form.host || "127.0.0.1",
          port: form.port,
          database: form.database || "local_db",
          status: "unknown",
          tableCount: 0,
          fieldCount: 0,
          owner: "Admin",
          lastSyncAt: "",
          agentCount: 0,
          description: form.description,
        };
        setConnections((items) => [created, ...items]);
        setSelectedId(created.id);
        setNotice("后端不可用，已在 mock fallback 中临时添加连接。");
      } else {
        const created = await createDatabaseConnection(form);
        await loadOverview();
        setSelectedId(created.id);
        setNotice("数据库连接已保存，密码未返回前端。");
      }
      setShowCreateForm(false);
      setForm(defaultForm);
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "创建数据库连接失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleTestConnection() {
    if (!selectedId) return;
    setIsMutating(true);
    setNotice("");
    try {
      const result = isFallback
        ? { success: true, latency: 118, message: "mock fallback 连接成功", database: selectedConnection?.database, detectedTables: selectedConnection?.tableCount }
        : await testDatabaseConnection({ id: selectedId });
      setNotice(result.success ? `${result.message}，耗时 ${result.latency ?? "-"}ms，检测到 ${result.detectedTables ?? 0} 张表。` : `${result.errorCode}: ${result.message}`);
      if (!isFallback) await loadOverview();
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "测试连接失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDeleteConnection() {
    if (!selectedId || !window.confirm("确认删除这个数据库连接？后端会同时清理该连接的 schema 缓存和查询日志。")) return;
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        setConnections((items) => items.filter((item) => item.id !== selectedId));
        setSelectedId("");
        setNotice("当前使用 mock fallback，已从页面状态删除连接。");
      } else {
        await deleteDatabaseConnection(selectedId);
        setDetail(null);
        setSchema([]);
        setSelectedTable("");
        await loadOverview();
        setNotice("数据库连接已删除。");
      }
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "删除数据库连接失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleRenameConnection() {
    if (!selectedId || !detail) return;
    const name = window.prompt("请输入新的连接名称", detail.name);
    if (!name?.trim() || name.trim() === detail.name) return;
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        setConnections((items) => items.map((item) => item.id === selectedId ? { ...item, name: name.trim() } : item));
        setDetail({ ...detail, name: name.trim() });
        setNotice("当前使用 mock fallback，连接名称只更新在页面状态中。");
      } else {
        const updated = await updateDatabaseConnection(selectedId, { ...detail, name: name.trim() });
        setDetail(updated);
        await loadOverview();
        setNotice("数据库连接已更新。");
      }
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "更新数据库连接失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleSyncSchema() {
    if (!selectedId) return;
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        setNotice("当前使用 mock fallback，已模拟完成 schema 同步。");
      } else {
        const result = await syncDatabaseSchema(selectedId);
        setNotice(`同步完成：${result.tableCount} 张表，${result.fieldCount} 个字段。`);
        await loadOverview();
        await loadConnection(selectedId);
      }
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "同步表结构失败");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleRunQuery() {
    if (!selectedId || !sql.trim()) return;
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        if (!/^\s*select\b/i.test(sql) || /\b(insert|update|delete|drop|alter|truncate|create)\b/i.test(sql)) {
          setQueryResult({ success: false, duration: 0, rowCount: 0, columns: [], rows: [], message: "mock fallback 已拦截危险 SQL" });
        } else {
          const rows = preview?.rows ?? [];
          setQueryResult({ success: true, duration: 18, rowCount: rows.length, columns: preview?.columns ?? [], rows });
        }
      } else {
        setQueryResult(await executeDatabaseQuery({ connectionId: selectedId, sql }));
      }
    } catch (caught) {
      setQueryResult({ success: false, duration: 0, rowCount: 0, columns: [], rows: [], message: caught instanceof Error ? caught.message : "SQL 查询失败" });
    } finally {
      setIsMutating(false);
    }
  }

  async function handleSaveBindings() {
    setIsMutating(true);
    setNotice("");
    try {
      if (isFallback) {
        setNotice("当前使用 mock fallback，授权配置只保存在页面状态中。");
      } else {
        setBindings(await saveAgentDatabaseBindings(bindings));
        setNotice("Agent 数据库授权配置已保存。");
      }
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "保存授权配置失败");
    } finally {
      setIsMutating(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">Database Integration</div>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-adc-text">数据库接入中心</h1>
          <p className="mt-2 text-sm text-adc-muted">通过后端 API 安全管理 PostgreSQL / MySQL 连接、表结构、只读查询和 Agent 数据授权。</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isFallback ? <Pill tone="amber">Mock fallback</Pill> : <Pill tone="green">真实后端 API</Pill>}
          <Button variant="secondary" onClick={loadOverview}>
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
          <Button variant="primary" onClick={() => setShowCreateForm((value) => !value)}>
            <Plus className="h-4 w-4" />
            新增连接
          </Button>
        </div>
      </div>

        {error ? <Notice tone="amber" message={error} /> : null}
        {notice ? <Notice tone="blue" message={notice} /> : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <StatCard title="连接总数" value={stats?.totalConnections ?? 0} icon={<Database className="h-5 w-5" />} />
          <StatCard title="在线连接" value={stats?.onlineConnections ?? 0} icon={<Wifi className="h-5 w-5" />} tone="green" />
          <StatCard title="表总数" value={stats?.totalTables ?? 0} icon={<Table2 className="h-5 w-5" />} tone="purple" />
          <StatCard title="今日查询" value={stats?.todayQueries ?? 0} icon={<TerminalSquare className="h-5 w-5" />} tone="orange" />
          <StatCard title="异常连接" value={stats?.errorConnections ?? 0} icon={<AlertCircle className="h-5 w-5" />} tone="red" />
        </div>

        {showCreateForm ? (
          <CreateConnectionForm
            form={form}
            isSaving={isMutating}
            onChange={setForm}
            onSubmit={handleCreateConnection}
            onCancel={() => setShowCreateForm(false)}
          />
        ) : null}

        <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
          <ConnectionList
            connections={connections}
            selectedId={selectedId}
            isLoading={isLoading}
            onSelect={setSelectedId}
          />

          <section className="space-y-5">
            <ConnectionDetail
              detail={detail}
              isLoading={isDetailLoading}
              onTest={handleTestConnection}
              onSync={handleSyncSchema}
              onRename={handleRenameConnection}
              onDelete={handleDeleteConnection}
              isMutating={isMutating}
            />

            <Card className="overflow-hidden">
              <div className="border-b border-adc-border px-5">
                <Tabs tabs={[...tabs]} active={activeTab} onChange={(value) => setActiveTab(value as DatabaseTab)} />
              </div>
              <div className="p-5">
                {activeTab === "表结构" ? (
                  <SchemaPanel schema={schema} selectedTable={selectedTable} onSelectTable={setSelectedTable} />
                ) : null}
                {activeTab === "字段信息" ? <ColumnsPanel columns={columns} tableName={selectedTable} /> : null}
                {activeTab === "数据预览" ? <PreviewPanel preview={preview} tableName={selectedTable} /> : null}
                {activeTab === "SQL 查询" ? (
                  <QueryPanel sql={sql} result={queryResult} isRunning={isMutating} onSqlChange={setSql} onRun={handleRunQuery} />
                ) : null}
              </div>
            </Card>
          </section>

          <aside className="space-y-5">
            <SyncLogPanel logs={syncLogs} />
            <AgentBindingPanel
              bindings={bindings}
              onChange={setBindings}
              onSave={handleSaveBindings}
              isSaving={isMutating}
            />
          </aside>
        </div>
    </div>
  );
}

function ConnectionList({
  connections,
  selectedId,
  isLoading,
  onSelect,
}: {
  connections: DatabaseConnectionDto[];
  selectedId: string;
  isLoading: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-adc-border p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-adc-text">数据库连接</h2>
          <span className="text-xs text-adc-muted">{connections.length} 个连接</span>
        </div>
        <Input className="mt-3 h-10 rounded-xl" placeholder="搜索连接..." leadingIcon={<Search className="h-4 w-4" />} />
      </div>
      <div className="adc-scrollbar max-h-[720px] space-y-3 overflow-y-auto p-3">
        {isLoading ? <LoadingBlock label="正在加载连接列表..." /> : null}
        {!isLoading && connections.length === 0 ? <EmptyBlock label="暂无数据库连接" /> : null}
        {connections.map((connection) => (
          <button
            key={connection.id}
            type="button"
            onClick={() => onSelect(connection.id)}
            className={cn(
              "w-full rounded-2xl border p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40",
              selectedId === connection.id ? "border-blue-500 bg-blue-50/70 shadow-sm" : "border-adc-border bg-white",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-adc-text">{connection.name}</div>
                <div className="mt-1 truncate text-xs text-adc-muted">{connection.host}:{connection.port}/{connection.database}</div>
              </div>
              <StatusBadge status={connection.status} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <MiniStat label="表" value={connection.tableCount} />
              <MiniStat label="字段" value={connection.fieldCount} />
              <MiniStat label="Agent" value={connection.agentCount} />
            </div>
            <p className="mt-3 line-clamp-2 text-xs leading-5 text-adc-muted">{connection.description || "暂无描述"}</p>
          </button>
        ))}
      </div>
    </Card>
  );
}

function ConnectionDetail({
  detail,
  isLoading,
  onTest,
  onSync,
  onRename,
  onDelete,
  isMutating,
}: {
  detail: DatabaseConnectionDetailDto | null;
  isLoading: boolean;
  onTest: () => void;
  onSync: () => void;
  onRename: () => void;
  onDelete: () => void;
  isMutating: boolean;
}) {
  if (isLoading) return <Card className="p-5"><LoadingBlock label="正在加载连接详情..." /></Card>;
  if (!detail) return <Card className="p-5"><EmptyBlock label="请选择一个数据库连接" /></Card>;
  return (
    <Card className="p-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-adc-text">{detail.name}</h2>
            <StatusBadge status={detail.status} />
            <Pill tone="blue">{detail.type.toUpperCase()}</Pill>
          </div>
          <p className="mt-2 text-sm text-adc-muted">{detail.description || "暂无描述"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onTest} disabled={isMutating}>
            {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}
            测试连接
          </Button>
          <Button variant="primary" onClick={onSync} disabled={isMutating}>
            {isMutating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            同步表结构
          </Button>
          <Button variant="secondary" onClick={onRename} disabled={isMutating}>
            <Save className="h-4 w-4" />
            重命名
          </Button>
          <Button variant="secondary" onClick={onDelete} disabled={isMutating}>
            <Trash2 className="h-4 w-4" />
            删除
          </Button>
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <InfoTile label="连接地址" value={`${detail.host}:${detail.port}`} />
        <InfoTile label="数据库" value={detail.database} />
        <InfoTile label="只读用户" value={detail.username} />
        <InfoTile label="连接池" value={`${detail.poolSize} / ${detail.timeout}s`} />
        <InfoTile label="表 / 字段" value={`${detail.tableCount} / ${detail.fieldCount}`} />
        <InfoTile label="今日查询" value={`${detail.todayQueries}`} />
        <InfoTile label="平均延迟" value={detail.avgLatency || "-"} />
        <InfoTile label="成功率" value={detail.successRate === null ? "-" : `${detail.successRate}%`} />
      </div>
    </Card>
  );
}

function SchemaPanel({ schema, selectedTable, onSelectTable }: { schema: DatabaseTableDto[]; selectedTable: string; onSelectTable: (table: string) => void }) {
  if (schema.length === 0) return <EmptyBlock label="暂无表结构，请先同步 schema" />;
  return (
    <div className="overflow-hidden rounded-2xl border border-adc-border">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="w-[28%] px-4 py-3">表名</th>
            <th className="w-[28%] px-4 py-3">说明</th>
            <th className="w-[14%] px-4 py-3">行数</th>
            <th className="w-[12%] px-4 py-3">字段</th>
            <th className="w-[18%] px-4 py-3">敏感级别</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-adc-border bg-white">
          {schema.map((table) => (
            <tr key={table.tableName} onClick={() => onSelectTable(table.tableName)} className={cn("cursor-pointer hover:bg-blue-50/40", selectedTable === table.tableName && "bg-blue-50")}>
              <td className="px-4 py-3 font-semibold text-adc-text">{table.tableName}</td>
              <td className="truncate px-4 py-3 text-adc-muted">{table.comment || "-"}</td>
              <td className="px-4 py-3 text-slate-600">{formatNumber(table.rowCount)}</td>
              <td className="px-4 py-3 text-slate-600">{table.fieldCount}</td>
              <td className="px-4 py-3"><SensitiveBadge level={table.sensitiveLevel} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ColumnsPanel({ columns, tableName }: { columns: DatabaseColumnDto[]; tableName: string }) {
  if (!tableName) return <EmptyBlock label="请选择一张表" />;
  if (columns.length === 0) return <EmptyBlock label="暂无字段信息" />;
  return (
    <div>
      <div className="mb-4 text-sm font-semibold text-adc-text">{tableName} 字段结构</div>
      <div className="grid gap-3 md:grid-cols-2">
        {columns.map((column) => (
          <div key={column.name} className="rounded-2xl border border-adc-border bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-mono text-sm font-bold text-adc-text">{column.name}</div>
              <div className="flex gap-1">
                {column.isPrimaryKey ? <Pill tone="purple">PK</Pill> : null}
                {column.isSensitive ? <Pill tone="amber">敏感</Pill> : null}
                {column.isMasked ? <Pill tone="green">脱敏</Pill> : null}
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">{column.type}</div>
            <p className="mt-2 text-sm text-adc-muted">{column.comment || "暂无字段说明"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewPanel({ preview, tableName }: { preview: DatabasePreviewDto | null; tableName: string }) {
  if (!tableName) return <EmptyBlock label="请选择一张表" />;
  if (!preview || preview.rows.length === 0) return <EmptyBlock label="暂无可预览数据" />;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold text-adc-text">{tableName} 数据预览</div>
        {preview.masked ? <Pill tone="green">敏感字段已脱敏</Pill> : <Pill tone="slate">无敏感字段</Pill>}
      </div>
      <DataTable columns={preview.columns} rows={preview.rows} />
    </div>
  );
}

function QueryPanel({
  sql,
  result,
  isRunning,
  onSqlChange,
  onRun,
}: {
  sql: string;
  result: DatabaseQueryResultDto | null;
  isRunning: boolean;
  onSqlChange: (value: string) => void;
  onRun: () => void;
}) {
  return (
    <div className="space-y-4">
      <textarea
        value={sql}
        onChange={(event) => onSqlChange(event.target.value)}
        className="h-32 w-full resize-none rounded-2xl border border-adc-border bg-slate-950 p-4 font-mono text-sm leading-6 text-blue-50 outline-none ring-blue-100 focus:ring-4"
        spellCheck={false}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-adc-muted">只允许 SELECT；后端会拦截写操作、多语句和危险关键字，并自动限制最大 LIMIT。</div>
        <Button variant="primary" onClick={onRun} disabled={isRunning}>
          {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          执行只读查询
        </Button>
      </div>
      {result ? (
        <div className="rounded-2xl border border-adc-border bg-white p-4">
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            <Pill tone={result.success ? "green" : "red"}>{result.success ? "查询成功" : "查询失败"}</Pill>
            <span className="text-adc-muted">耗时 {result.duration}ms</span>
            <span className="text-adc-muted">返回 {result.rowCount} 行</span>
            {result.message ? <span className="text-red-600">{result.message}</span> : null}
          </div>
          {result.rows.length ? <DataTable columns={result.columns} rows={result.rows} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function SyncLogPanel({ logs }: { logs: DatabaseSyncLogDto[] }) {
  return (
    <Card className="p-5">
      <h3 className="text-base font-bold text-adc-text">同步日志</h3>
      <div className="mt-4 space-y-3">
        {logs.length === 0 ? <EmptyBlock label="暂无同步日志" compact /> : null}
        {logs.slice(0, 5).map((log) => (
          <div key={log.id} className="rounded-2xl border border-adc-border bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-adc-text">{log.databaseName}</div>
              <Pill tone={log.status === "success" ? "green" : "red"}>{log.status}</Pill>
            </div>
            <div className="mt-1 text-xs text-adc-muted">{log.detail}</div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Clock3 className="h-3.5 w-3.5" />
              {formatDate(log.time)} · {log.duration}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function AgentBindingPanel({
  bindings,
  onChange,
  onSave,
  isSaving,
}: {
  bindings: AgentDatabaseBindingDto[];
  onChange: (bindings: AgentDatabaseBindingDto[]) => void;
  onSave: () => void;
  isSaving: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-adc-text">Agent 数据授权</h3>
        <Button variant="secondary" className="h-9 px-3" onClick={onSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          保存
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        {bindings.length === 0 ? <EmptyBlock label="暂无 Agent 授权配置" compact /> : null}
        {bindings.map((binding, index) => (
          <div key={binding.agentId} className="rounded-2xl border border-adc-border bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-adc-text">{binding.agentName}</div>
              <Pill tone={binding.sqlAllowed ? "green" : "slate"}>{binding.sqlAllowed ? "SQL 已授权" : "SQL 禁用"}</Pill>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <MiniStat label="库" value={binding.allowedDatabases} />
              <MiniStat label="表" value={binding.allowedTables} />
              <MiniStat label="上限" value={binding.maxRows} />
            </div>
            <label className="mt-3 flex items-center justify-between text-sm">
              <span className="text-adc-muted">需要审批</span>
              <input
                type="checkbox"
                checked={binding.approvalRequired}
                onChange={(event) => {
                  const next = [...bindings];
                  next[index] = { ...binding, approvalRequired: event.target.checked };
                  onChange(next);
                }}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
            <div className="mt-3 flex items-center gap-2 text-xs text-adc-muted">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              敏感策略：{binding.sensitivePolicy}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CreateConnectionForm({
  form,
  isSaving,
  onChange,
  onSubmit,
  onCancel,
}: {
  form: CreateDatabaseConnectionPayload;
  isSaving: boolean;
  onChange: (form: CreateDatabaseConnectionPayload) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <Card className="mt-5 p-5">
      <form onSubmit={onSubmit}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-adc-text">新增数据库连接</h2>
            <p className="mt-1 text-sm text-adc-muted">密码只提交到后端保存，不会回显到前端。</p>
          </div>
          <LockKeyhole className="h-5 w-5 text-blue-600" />
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Field label="连接名称" value={form.name} onChange={(value) => onChange({ ...form, name: value })} required />
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">类型</span>
            <select
              value={form.type}
              onChange={(event) => onChange({ ...form, type: event.target.value as CreateDatabaseConnectionPayload["type"], port: event.target.value === "mysql" ? 3306 : 5432 })}
              className="h-10 w-full rounded-xl border border-adc-border bg-white px-3 text-sm"
            >
              <option value="mysql">MySQL</option>
              <option value="postgresql">PostgreSQL</option>
            </select>
          </label>
          <Field label="Host" value={form.host} onChange={(value) => onChange({ ...form, host: value })} required />
          <Field label="Port" type="number" value={String(form.port)} onChange={(value) => onChange({ ...form, port: Number(value || 0) })} required />
          <Field label="Database" value={form.database} onChange={(value) => onChange({ ...form, database: value })} required />
          <Field label="Username" value={form.username} onChange={(value) => onChange({ ...form, username: value })} required />
          <Field label="Password" type="password" value={form.password} onChange={(value) => onChange({ ...form, password: value })} required />
          <Field label="描述" value={form.description} onChange={(value) => onChange({ ...form, description: value })} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.sslEnabled} onChange={(event) => onChange({ ...form, sslEnabled: event.target.checked })} className="h-4 w-4 accent-blue-600" />
            启用 SSL
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onCancel}>取消</Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              保存连接
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-xl border border-adc-border bg-white px-3 text-sm outline-none ring-blue-100 focus:ring-4"
      />
    </label>
  );
}

function DataTable({ columns, rows }: { columns: string[]; rows: Record<string, unknown>[] }) {
  return (
    <div className="adc-scrollbar overflow-auto rounded-2xl border border-adc-border">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            {columns.map((column) => <th key={column} className="whitespace-nowrap px-4 py-3">{column}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-adc-border bg-white">
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => <td key={column} className="max-w-[260px] truncate px-4 py-3 text-slate-700">{String(row[column] ?? "")}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatCard({ title, value, icon, tone = "blue" }: { title: string; value: number; icon: ReactNode; tone?: "blue" | "green" | "purple" | "orange" | "red" }) {
  const classes = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-adc-muted">{title}</div>
          <div className="mt-2 text-2xl font-bold text-adc-text">{formatNumber(value)}</div>
        </div>
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-2xl", classes[tone])}>{icon}</div>
      </div>
    </Card>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-adc-border bg-slate-50 p-3">
      <div className="text-xs text-adc-muted">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-adc-text">{value}</div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-2 py-2">
      <div className="font-bold text-adc-text">{formatNumber(value)}</div>
      <div className="mt-0.5 text-adc-muted">{label}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const icon = status === "online" ? <CheckCircle2 className="h-3.5 w-3.5" /> : status === "error" ? <XCircle className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />;
  const tone = status === "online" ? "green" : status === "error" ? "red" : "slate";
  return <Pill tone={tone}>{icon}{status}</Pill>;
}

function SensitiveBadge({ level }: { level: string }) {
  const tone = level === "high" ? "red" : level === "medium" ? "amber" : "green";
  return <Pill tone={tone}>{level}</Pill>;
}

function Pill({ children, tone = "slate" }: { children: ReactNode; tone?: "blue" | "green" | "amber" | "red" | "purple" | "slate" }) {
  const classes = {
    blue: "border-blue-100 bg-blue-50 text-blue-700",
    green: "border-emerald-100 bg-emerald-50 text-emerald-700",
    amber: "border-amber-100 bg-amber-50 text-amber-700",
    red: "border-red-100 bg-red-50 text-red-700",
    purple: "border-purple-100 bg-purple-50 text-purple-700",
    slate: "border-slate-200 bg-slate-50 text-slate-600",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold", classes[tone])}>{children}</span>;
}

function Notice({ message, tone }: { message: string; tone: "amber" | "blue" }) {
  return (
    <div className={cn("mb-4 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm", tone === "amber" ? "border-amber-100 bg-amber-50 text-amber-700" : "border-blue-100 bg-blue-50 text-blue-700")}>
      <AlertCircle className="h-4 w-4 shrink-0" />
      {message}
    </div>
  );
}

function LoadingBlock({ label }: { label: string }) {
  return <div className="flex items-center gap-2 rounded-2xl bg-slate-50 p-4 text-sm text-adc-muted"><Loader2 className="h-4 w-4 animate-spin" />{label}</div>;
}

function EmptyBlock({ label, compact = false }: { label: string; compact?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-adc-border bg-slate-50 text-center text-sm text-adc-muted", compact ? "p-4" : "min-h-[180px] p-8")}>
      <Eye className="mb-2 h-5 w-5 text-slate-400" />
      {label}
    </div>
  );
}

function formatNumber(value: number | string) {
  if (typeof value === "string") return value;
  return new Intl.NumberFormat("zh-CN").format(value);
}

function formatDate(value: string) {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return value || "-";
  return new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(timestamp));
}
