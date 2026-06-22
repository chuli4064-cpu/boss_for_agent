import { del, get, post, put } from "./client";
import type { Agent } from "../types";

export function listAgents() {
  return get<Agent[]>("/agents");
}

export function getAgent(id: string) {
  return get<Agent>(`/agents/${encodeURIComponent(id)}`);
}

export function createAgent(payload: Partial<Agent>) {
  return post<Agent>("/agents", payload);
}

export function updateAgent(id: string, payload: Partial<Agent>) {
  return put<Agent>(`/agents/${encodeURIComponent(id)}`, payload);
}

export function deleteAgent(id: string) {
  return del<{ success: boolean }>(`/agents/${encodeURIComponent(id)}`);
}
