import type { CartEntry } from "@/model/menu.model";
import type { OrderDetail, OrderQuote } from "@/model/order.model";
import { API_ENDPOINTS } from "@/utils/constants";

export async function endCustomerSession(): Promise<void> {
  await fetch(API_ENDPOINTS.session, { method: "DELETE" });
}

export async function requestOrderQuote(cart: CartEntry[]): Promise<OrderQuote | null> {
  const res = await fetch(API_ENDPOINTS.orderQuote, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: cart.map((entry) => ({
        menuItemId: entry.item.id,
        quantity: entry.quantity,
        selectedModifierOptionIds: entry.selectedOptionIds,
      })),
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { quote: OrderQuote };
  return data.quote;
}

export async function submitCustomerOrder(params: {
  cart: CartEntry[];
  customerName?: string;
  customerNote?: string;
  preferredPaymentMethod?: "QRIS" | "CASH";
}): Promise<{ ok: true; orderNumber: string } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.orders, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: params.cart.map((entry) => ({
        menuItemId: entry.item.id,
        quantity: entry.quantity,
        selectedModifierOptionIds: entry.selectedOptionIds,
      })),
      customerName: params.customerName?.trim() || undefined,
      customerNote: params.customerNote?.trim() || undefined,
      preferredPaymentMethod: params.preferredPaymentMethod,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Could not place order.",
    };
  }
  return { ok: true, orderNumber: data.order.orderNumber as string };
}

export async function fetchOrderByNumber(orderNumber: string): Promise<OrderDetail | null> {
  const res = await fetch(API_ENDPOINTS.orderByNumber(orderNumber), {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { order: OrderDetail };
  return data.order;
}

export async function confirmCustomerOrderReceived(
  orderNumber: string,
  payload?: { rating?: number; tipAmount?: number; note?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.orderConfirmReceived(orderNumber), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(payload?.rating ? { rating: payload.rating } : {}),
      ...(payload?.tipAmount && payload.tipAmount > 0 ? { tipAmount: payload.tipAmount } : {}),
      ...(payload?.note?.trim() ? { note: payload.note.trim() } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Could not confirm order receipt.",
    };
  }
  return { ok: true };
}

export async function submitOrderTip(
  orderNumber: string,
  payload: { amount: number; note?: string }
): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.orderTip(orderNumber), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: payload.amount,
      note: payload.note?.trim() || undefined,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Could not submit tip.",
    };
  }
  return { ok: true };
}

export interface MidtransSnapPayment {
  token: string;
  redirectUrl: string;
  midtransOrderId: string;
  amount: number;
  amountFormatted: string;
  clientKey: string | null;
  isProduction: boolean;
}

export async function createCustomerMidtransPayment(
  orderNumber: string
): Promise<{ ok: true; payment: MidtransSnapPayment } | { ok: false; message: string }> {
  const res = await fetch(API_ENDPOINTS.orderMidtransSnap(orderNumber), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      message: data.message || data.error || "Could not start online payment.",
    };
  }
  return { ok: true, payment: data.payment as MidtransSnapPayment };
}
