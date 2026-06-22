import { del, get, post, put } from "./client";

export interface WorkflowDto {
  id: string;
  name: string;
  description: string;
  status: string;
  owner: string;
  nodes_json: unknown[];
  edges_json: unknown[];
  nodes: unknown[];
  edges: unknown[];
}

export function listWorkflows() {
  return get<WorkflowDto[]>("/workflows");
}

export function getWorkflow(id: string) {
  return get<WorkflowDto>(`/workflows/${encodeURIComponent(id)}`);
}

export function createWorkflow(payload: Partial<WorkflowDto>) {
  return post<WorkflowDto>("/workflows", payload);
}

export function updateWorkflow(id: string, payload: Partial<WorkflowDto>) {
  return put<WorkflowDto>(`/workflows/${encodeURIComponent(id)}`, payload);
}

export function deleteWorkflow(id: string) {
  return del<{ success: boolean }>(`/workflows/${encodeURIComponent(id)}`);
}
