import type { DashboardSummaryDto } from "../types";
import { get } from "./client";

export function getDashboardSummary() {
  return get<DashboardSummaryDto>("/dashboard/summary");
}
