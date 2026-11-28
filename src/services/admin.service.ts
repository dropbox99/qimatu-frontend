import type { StaffUser } from "@/model/auth.model";
import type { OrderDetail, PrintJobRecord } from "@/model/order.model";
import type { AdminTablesResponse } from "@/model/table.model";
import { API_ENDPOINTS, type OrderStatus, type OrderType, type TableStatus } from "@/utils/constants";

export async function fetchCurrentStaff(): Promise<StaffUser | null> {
  const res = await fetch(API_ENDPOINTS.adminAuthMe);
  if (!res.ok) return null;
  const data = (await res.json()) as { staff: StaffUser };
  return data.staff;
}

export async function loginStaff(
  username: string,
  pin: string
): Promise<{ ok: true; staff: StaffUser } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminAuthLogin, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: username.trim() || "admin", pin }),
  });
  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || "Invalid username or password.",
    };
  }
  return { ok: true, staff: data.staff as StaffUser };
}

export async function logoutStaff(): Promise<void> {
  await fetch(API_ENDPOINTS.adminAuthLogout, { method: "POST" });
}

export async function fetchAdminOrders(): Promise<OrderDetail[] | null> {
  const res = await fetch(API_ENDPOINTS.adminOrders, { cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as { orders: OrderDetail[] };
  return data.orders;
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus,
  verification?: { servedConfirmed?: boolean; billHandedConfirmed?: boolean }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminOrderStatus(orderId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status,
      ...(verification ?? {}),
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      message: data.message || data.error || "Failed to update order status.",
    };
  }
  return { ok: true };
}

export async function toggleAdminOrderItemPrepared(
  orderItemId: string,
  isPrepared: boolean
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminOrderItemPrepared(orderItemId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isPrepared }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      message: data.message || data.error || "Failed to update item checklist.",
    };
  }
  return { ok: true };
}

export async function payAdminOrderCash(orderId: string): Promise<void> {
  await fetch(API_ENDPOINTS.adminOrderPay(orderId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method: "CASH", printPaidReceipt: true }),
  });
}

export async function printAdminOrderBill(
  orderId: string
): Promise<PrintJobRecord | null> {
  const res = await fetch(API_ENDPOINTS.adminOrderPrintBill(orderId), {
    method: "POST",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { printJob: PrintJobRecord };
  return data.printJob;
}

export async function fetchAdminTables(): Promise<AdminTablesResponse | null> {
  const res = await fetch(API_ENDPOINTS.adminTables, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as AdminTablesResponse;
}

export async function createAdminZone(params: {
  name: string;
  description?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminZones, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: params.name.trim(),
      description: params.description?.trim() || null,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { ok: false, message: data.message || data.error || "Failed to create zone." };
  }
  return { ok: true };
}

export async function deleteAdminZone(
  zoneId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminZoneById(zoneId), { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { ok: false, message: data.message || data.error || "Failed to delete zone." };
  }
  return { ok: true };
}

export async function createAdminTable(params: {
  tableNumber: string;
  displayName?: string;
  capacity: number;
  zoneId?: string | null;
  hasPowerOutlet?: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminTables, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tableNumber: params.tableNumber.trim(),
      displayName: params.displayName?.trim() || undefined,
      capacity: params.capacity,
      zoneId: params.zoneId || null,
      hasPowerOutlet: params.hasPowerOutlet ?? false,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return { ok: false, message: data.message || data.error || "Failed to add table" };
  }
  return { ok: true };
}

export async function updateAdminTableStatus(
  tableId: string,
  status: TableStatus
): Promise<void> {
  await fetch(API_ENDPOINTS.adminTableStatus(tableId), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export async function rotateAdminQrCode(
  orderType: OrderType,
  tableId?: string
): Promise<void> {
  await fetch(API_ENDPOINTS.adminQrRotate, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderType, tableId }),
  });
}

export async function rotateAllAdminQrCodes(): Promise<{
  rotatedTables: number;
  rotatedAt: string;
} | null> {
  const res = await fetch(API_ENDPOINTS.adminQrRotateAll, { method: "POST" });
  if (!res.ok) return null;
  return (await res.json()) as { rotatedTables: number; rotatedAt: string };
}

export interface AdminMidtransQrisPayload {
  orderId: string;
  orderNumber: string;
  midtransOrderId: string;
  transactionId: string | null;
  qrString: string | null;
  qrUrl: string | null;
  qrSvg: string | null;
  amount: number;
  amountFormatted: string;
  expiryTime: string | null;
}

export async function markAdminOrderBillHanded(
  orderId: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminOrderBillHanded(orderId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      message: data.message || data.error || "Could not mark bill as handed.",
    };
  }
  return { ok: true };
}

export async function createAdminMidtransQris(
  orderId: string
): Promise<{ ok: true; qris: AdminMidtransQrisPayload } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.adminOrderMidtransQris(orderId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Could not generate Midtrans QRIS.",
    };
  }
  return { ok: true, qris: data.qris as AdminMidtransQrisPayload };
}
