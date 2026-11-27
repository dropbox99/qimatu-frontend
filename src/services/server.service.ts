import { cookies } from "next/headers";
import type { CafeInfo, QrSession } from "@/model/auth.model";
import type { MenuResponse } from "@/model/menu.model";
import { getBackendBaseUrl } from "@/utils/common";
import { API_ENDPOINTS } from "@/utils/constants";

async function serverBackendFetch(path: string, init?: RequestInit): Promise<Response> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const headers = new Headers(init?.headers);
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }

  return fetch(`${getBackendBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

export async function activateQrToken(
  token: string,
  waiterStaffId?: string
): Promise<Response> {
  return fetch(`${getBackendBaseUrl()}${API_ENDPOINTS.qrActivate}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      ...(waiterStaffId ? { waiterStaffId } : {}),
    }),
    cache: "no-store",
  });
}

export async function getServerSession(): Promise<{
  session: QrSession | null;
  cafe: CafeInfo | null;
  backendUnavailable?: boolean;
}> {
  try {
    const res = await serverBackendFetch(API_ENDPOINTS.session);
    if (!res.ok) {
      return { session: null, cafe: null };
    }
    const data = (await res.json()) as { session: QrSession | null; cafe: CafeInfo | null };
    return { session: data.session ?? null, cafe: data.cafe ?? null };
  } catch {
    return { session: null, cafe: null, backendUnavailable: true };
  }
}

export async function getServerMenu(): Promise<MenuResponse | null> {
  try {
    const res = await serverBackendFetch(API_ENDPOINTS.menu);
    if (!res.ok) return null;
    return (await res.json()) as MenuResponse;
  } catch {
    return null;
  }
}
