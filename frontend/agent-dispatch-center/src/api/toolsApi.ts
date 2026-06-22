import { del, get, post, put } from "./client";

export interface ToolDto {
  id: string;
  name: string;
  category: string;
  status: "online" | "offline" | "maintenance" | string;
  description: string;
  endpoint: string;
  permissions: string[];
  config: Record<string, unknown>;
}

export function listTools() {
  return get<ToolDto[]>("/tools");
}

export function getTool(id: string) {
  return get<ToolDto>(`/tools/${encodeURIComponent(id)}`);
}

export function createTool(payload: Partial<ToolDto>) {
  return post<ToolDto>("/tools", payload);
}

export function updateTool(id: string, payload: Partial<ToolDto>) {
  return put<ToolDto>(`/tools/${encodeURIComponent(id)}`, payload);
}

export function deleteTool(id: string) {
  return del<{ success: boolean }>(`/tools/${encodeURIComponent(id)}`);
}
