import type { RoleRecord, StaffAccount } from "@/model/auth.model";
import { API_ENDPOINTS } from "@/utils/constants";
import type { RolePermissions } from "@/utils/permissions";

export interface AdminStaffResponse {
  roles: RoleRecord[];
  staff: StaffAccount[];
}

export async function fetchStaffUsers(): Promise<AdminStaffResponse> {
  const res = await fetch(API_ENDPOINTS.adminStaff, { cache: "no-store" });
  if (!res.ok) return { roles: [], staff: [] };
  return (await res.json()) as AdminStaffResponse;
}

export interface CreateStaffPayload {
  name: string;
  username: string;
  password: string;
  roleId: string;
  isActive: boolean;
}

export async function createStaffUser(
  payload: CreateStaffPayload
): Promise<{ ok: true; staff: StaffAccount } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminStaff, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Failed to create staff account.",
    };
  }
  return { ok: true, staff: data.staff as StaffAccount };
}

export interface UpdateStaffPayload {
  name?: string;
  username?: string;
  password?: string;
  roleId?: string;
  isActive?: boolean;
}

export async function updateStaffUser(
  id: string,
  payload: UpdateStaffPayload
): Promise<{ ok: true; staff: StaffAccount } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminStaffById(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Failed to update staff account.",
    };
  }
  return { ok: true, staff: data.staff as StaffAccount };
}

export async function deleteStaffUser(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminStaffById(id), {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = await res.json();
    return {
      ok: false,
      message: data.message || data.error || "Failed to delete staff account.",
    };
  }
  return { ok: true };
}

export interface CreateRolePayload {
  code: string;
  name: string;
  description?: string;
  permissions: RolePermissions;
}

export async function createRole(
  payload: CreateRolePayload
): Promise<{ ok: true; role: RoleRecord } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminRoles, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Failed to create role.",
    };
  }
  return { ok: true, role: data.role as RoleRecord };
}

export interface UpdateRolePayload {
  name?: string;
  description?: string | null;
  permissions?: RolePermissions;
}

export async function updateRole(
  id: string,
  payload: UpdateRolePayload
): Promise<{ ok: true; role: RoleRecord } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminRoleById(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Failed to update role.",
    };
  }
  return { ok: true, role: data.role as RoleRecord };
}

export async function deleteRole(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminRoleById(id), {
    method: "DELETE",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      message: data.message || data.error || "Failed to delete role.",
    };
  }
  return { ok: true };
}
