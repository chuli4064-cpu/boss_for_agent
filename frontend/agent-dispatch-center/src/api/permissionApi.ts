import type { PermissionItemDto, PermissionOverviewDto, PermissionRoleDto } from "../types";
import { get, patch, post, put } from "./client";

export function getPermissionOverview() {
  return get<PermissionOverviewDto>("/permissions");
}

export function setPermissionStatus(permissionId: string, status: PermissionItemDto["status"]) {
  return patch<PermissionItemDto>(`/permissions/${encodeURIComponent(permissionId)}/status`, { status });
}

export function setPermissionRoleStatus(roleId: string, status: PermissionRoleDto["status"]) {
  return patch<PermissionRoleDto>(`/permissions/roles/${encodeURIComponent(roleId)}/status`, { status });
}

export function listRoles() {
  return get<PermissionRoleDto[]>("/roles");
}

export function getRole(roleId: string) {
  return get<PermissionRoleDto>(`/roles/${encodeURIComponent(roleId)}`);
}

export function createRole(payload: Partial<PermissionRoleDto>) {
  return post<PermissionRoleDto>("/roles", payload);
}

export function updateRole(roleId: string, payload: Partial<PermissionRoleDto>) {
  return put<PermissionRoleDto>(`/roles/${encodeURIComponent(roleId)}`, payload);
}

export function saveRolePermissions(roleId: string, permissions: unknown[]) {
  return post(`/roles/${encodeURIComponent(roleId)}/permissions`, { permissions });
}
