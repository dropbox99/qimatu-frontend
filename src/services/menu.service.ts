import type { AdminMenuResponse } from "@/model/inquiry.model";
import { API_ENDPOINTS, type PrepStation } from "@/utils/constants";

export async function fetchAdminMenu(): Promise<AdminMenuResponse | null> {
  const res = await fetch(API_ENDPOINTS.adminMenu, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as AdminMenuResponse;
}

export async function createMenuCategory(params: {
  name: string;
  description?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminMenuCategories, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: params.name.trim(),
      description: params.description?.trim() || null,
    }),
  });
  if (!res.ok) {
    const data = await res.json();
    return { ok: false, message: data.message || data.error || "Failed to create category." };
  }
  return { ok: true };
}

export async function deleteMenuCategory(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminMenuCategoryById(id), { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json();
    return { ok: false, message: data.message || data.error || "Failed to delete category." };
  }
  return { ok: true };
}

export interface MenuItemFormPayload {
  categoryId: string;
  sku?: string | null;
  name: string;
  description?: string;
  basePrice: number;
  imageUrl?: string | null;
  prepStation: PrepStation;
  prepTimeMinutes: number;
  isAvailable: boolean;
  availableForDineIn: boolean;
  availableForTakeaway: boolean;
  modifierGroupIds: string[];
}

export async function createMenuItem(
  payload: MenuItemFormPayload
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminMenuItems, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json();
    return { ok: false, message: data.message || data.error || "Failed to create item." };
  }
  return { ok: true };
}

export async function updateMenuItem(
  id: string,
  payload: Partial<MenuItemFormPayload>
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminMenuItemById(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json();
    return { ok: false, message: data.message || data.error || "Failed to update item." };
  }
  return { ok: true };
}

export async function deleteMenuItem(
  id: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminMenuItemById(id), { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json();
    return { ok: false, message: data.message || data.error || "Failed to delete item." };
  }
  return { ok: true };
}
