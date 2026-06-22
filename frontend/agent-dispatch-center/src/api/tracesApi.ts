import { get } from "./client";

export function getRunTrace<T>(runId: string) {
  return get<T>(`/runs/${encodeURIComponent(runId)}/trace`);
}
