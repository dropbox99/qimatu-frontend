import type { TipAccumulationResponse } from "@/model/tip.model";
import { API_ENDPOINTS } from "@/utils/constants";

export async function fetchTipAccumulation(params?: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<TipAccumulationResponse | null> {
  const qs = new URLSearchParams();
  if (params?.dateFrom) qs.set("dateFrom", params.dateFrom);
  if (params?.dateTo) qs.set("dateTo", params.dateTo);
  const url = qs.toString()
    ? `${API_ENDPOINTS.adminTips}?${qs.toString()}`
    : API_ENDPOINTS.adminTips;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as TipAccumulationResponse;
}
