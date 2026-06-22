import { del, get, post, put } from "./client";
import type {
  AgentDatabaseBindingDto,
  CreateDatabaseConnectionPayload,
  DatabaseColumnDto,
  DatabaseConnectionDetailDto,
  DatabaseConnectionDto,
  DatabaseConnectionTestResultDto,
  DatabasePreviewDto,
  DatabaseQueryRequestDto,
  DatabaseQueryResultDto,
  DatabaseStatsDto,
  DatabaseSyncLogDto,
  DatabaseTableDto,
  TestDatabaseConnectionPayload,
} from "../types";

export function getDatabaseStats() {
  return get<DatabaseStatsDto>("/database/stats");
}

export function listDatabaseConnections() {
  return get<DatabaseConnectionDto[]>("/database/connections");
}

export function getDatabaseConnection(id: string) {
  return get<DatabaseConnectionDetailDto>(`/database/connections/${encodeURIComponent(id)}`);
}

export function createDatabaseConnection(payload: CreateDatabaseConnectionPayload) {
  return post<DatabaseConnectionDetailDto>("/database/connections", payload);
}

export function testDatabaseConnection(payload: TestDatabaseConnectionPayload) {
  const id = String((payload as { id?: string; connectionId?: string }).id || (payload as { connectionId?: string }).connectionId || "");
  if (id) {
    return post<DatabaseConnectionTestResultDto>(`/database/connections/${encodeURIComponent(id)}/test`, payload);
  }
  return post<DatabaseConnectionTestResultDto>("/database/connections/test", payload);
}

export function updateDatabaseConnection(id: string, payload: Partial<CreateDatabaseConnectionPayload>) {
  return put<DatabaseConnectionDetailDto>(`/database/connections/${encodeURIComponent(id)}`, payload);
}

export function deleteDatabaseConnection(id: string) {
  return del<{ success: boolean }>(`/database/connections/${encodeURIComponent(id)}`);
}

export function syncDatabaseSchema(id: string) {
  return post<{ success: boolean; tableCount: number; fieldCount: number; duration: number }>(
    `/database/connections/${encodeURIComponent(id)}/sync-schema`,
  );
}

export function getDatabaseSchema(id: string) {
  return get<DatabaseTableDto[]>(`/database/connections/${encodeURIComponent(id)}/schema`);
}

export function getTableColumns(connectionId: string, tableName: string) {
  return get<DatabaseColumnDto[]>(
    `/database/connections/${encodeURIComponent(connectionId)}/tables/${encodeURIComponent(tableName)}/columns`,
  );
}

export function getTablePreview(connectionId: string, tableName: string, limit = 20) {
  return get<DatabasePreviewDto>(
    `/database/connections/${encodeURIComponent(connectionId)}/tables/${encodeURIComponent(tableName)}/preview?limit=${limit}`,
  );
}

export function executeDatabaseQuery(payload: DatabaseQueryRequestDto) {
  return post<DatabaseQueryResultDto>("/database/query", payload);
}

export function getDatabaseSyncLogs() {
  return get<DatabaseSyncLogDto[]>("/database/sync-logs");
}

export function getAgentDatabaseBindings() {
  return get<AgentDatabaseBindingDto[]>("/database/agent-bindings");
}

export function saveAgentDatabaseBindings(bindings: AgentDatabaseBindingDto[]) {
  return post<AgentDatabaseBindingDto[]>("/database/agent-bindings", { bindings });
}
