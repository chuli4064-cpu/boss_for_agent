import { del, get, post, put } from "./client";
import type { RunDetail, RunRecord, RunTimelineStep } from "../data/mockRuns";

export function listRuns() {
  return get<RunRecord[]>("/runs");
}

export function getRun(runId: string) {
  return get<RunDetail>(`/runs/${encodeURIComponent(runId)}`);
}

export function createRun(payload: Partial<RunDetail>) {
  return post<RunDetail>("/runs", payload);
}

export function updateRun(runId: string, payload: Partial<RunDetail>) {
  return put<RunDetail>(`/runs/${encodeURIComponent(runId)}`, payload);
}

export function deleteRun(runId: string) {
  return del<{ success: boolean }>(`/runs/${encodeURIComponent(runId)}`);
}

export function listRunSteps(runId: string) {
  return get<RunTimelineStep[]>(`/runs/${encodeURIComponent(runId)}/steps`);
}

export function createRunStep(runId: string, payload: Partial<RunTimelineStep>) {
  return post<RunTimelineStep>(`/runs/${encodeURIComponent(runId)}/steps`, payload);
}
