import type { CustomerInquiry, OrderInquiryResponse } from "@/model/inquiry.model";
import {
  API_ENDPOINTS,
  type InquiryStatus,
  type InquiryType,
  type OrderStatus,
  type OrderType,
  type PaymentStatus,
} from "@/utils/constants";

export async function fetchCustomerInquiries(): Promise<CustomerInquiry[]> {
  const res = await fetch(API_ENDPOINTS.inquiries, { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { inquiries: CustomerInquiry[] };
  return data.inquiries;
}

export async function submitCustomerInquiry(params: {
  type: InquiryType;
  customerName?: string;
  message: string;
}): Promise<{ ok: true; inquiry: CustomerInquiry } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.inquiries, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: params.type,
      customerName: params.customerName?.trim() || undefined,
      message: params.message.trim(),
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    return { ok: false, message: data.message || data.error || "Could not send inquiry." };
  }
  return { ok: true, inquiry: data.inquiry as CustomerInquiry };
}

export async function fetchAdminInquiries(
  status?: InquiryStatus | ""
): Promise<CustomerInquiry[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const res = await fetch(`${API_ENDPOINTS.adminInquiries}${qs}`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = (await res.json()) as { inquiries: CustomerInquiry[] };
  return data.inquiries;
}

export async function updateAdminInquiry(
  id: string,
  payload: { status: InquiryStatus; staffReply?: string }
): Promise<boolean> {
  const res = await fetch(API_ENDPOINTS.adminInquiryById(id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function fetchOrderInquiry(filters: {
  search?: string;
  status?: OrderStatus | "";
  paymentStatus?: PaymentStatus | "";
  orderType?: OrderType | "";
  dateFrom?: string;
  dateTo?: string;
}): Promise<OrderInquiryResponse | null> {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.paymentStatus) params.set("paymentStatus", filters.paymentStatus);
  if (filters.orderType) params.set("orderType", filters.orderType);
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);

  const qs = params.toString();
  const res = await fetch(
    `${API_ENDPOINTS.adminOrderInquiries}${qs ? `?${qs}` : ""}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  return (await res.json()) as OrderInquiryResponse;
}
