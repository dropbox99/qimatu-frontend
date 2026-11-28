"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Heart,
  Receipt,
  ShoppingBag,
  Utensils,
  XCircle,
} from "lucide-react";
import type { OrderDetail } from "@/model/order.model";
import { OrderTrackerSkeleton } from "@/components/ui/Skeleton";
import { fetchOrderByNumber, submitOrderTip } from "@/services/customer.service";
import { API_ENDPOINTS, ORDER_TRACKER_STEPS } from "@/utils/constants";
import { formatMoney } from "@/utils/common";

const TIP_PRESETS = [5000, 10000, 20000, 50000];

export default function OrderTracker({ orderNumber }: { orderNumber: string }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedTip, setSelectedTip] = useState<number>(10000);
  const [customTip, setCustomTip] = useState("");
  const [tipNote, setTipNote] = useState("");
  const [tipSubmitting, setTipSubmitting] = useState(false);
  const [tipError, setTipError] = useState<string | null>(null);

  const isTerminal =
    order !== null &&
    (order.status === "CANCELLED" ||
      (order.status === "COMPLETED" && order.paymentStatus === "PAID"));

  const loadOrder = useCallback(async () => {
    try {
      const data = await fetchOrderByNumber(orderNumber);
      if (!data) {
        // Only show an error if we never successfully loaded the order
        setOrder((prev) => {
          if (!prev) {
            setError("Order not found for this device session.");
          }
          return prev;
        });
        return;
      }
      setOrder(data);
      setError(null);
    } catch {
      // keep last known order on transient network error
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
    if (isTerminal) return;

    const eventSource = new EventSource(API_ENDPOINTS.orderEvents(orderNumber));
    const onUpdate = () => {
      loadOrder();
    };
    eventSource.addEventListener("order.status_changed", onUpdate);
    eventSource.addEventListener("order.paid", onUpdate);

    const timer = setInterval(loadOrder, 6000);
    return () => {
      eventSource.close();
      clearInterval(timer);
    };
  }, [orderNumber, loadOrder, isTerminal]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm font-medium text-rose-600">{error}</p>
          <Link
            href="/menu"
            className="mt-4 inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Menu
          </Link>
        </div>
      </main>
    );
  }

  if (!order) {
    return <OrderTrackerSkeleton />;
  }

  async function handleTipSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = customTip.trim() ? Number(customTip) : selectedTip;
    if (!Number.isFinite(amount) || amount < 1000) {
      setTipError("Please enter a tip of at least Rp 1.000.");
      return;
    }
    setTipSubmitting(true);
    setTipError(null);
    const res = await submitOrderTip(orderNumber, {
      amount: Math.round(amount),
      note: tipNote.trim() || undefined,
    });
    setTipSubmitting(false);
    if (!res.ok) {
      setTipError(res.message);
      return;
    }
    setCustomTip("");
    setTipNote("");
    await loadOrder();
  }

  const isTakeaway = order.orderType === "TAKEAWAY";
  const isCancelled = order.status === "CANCELLED";
  const canTip =
    order.orderType === "DINE_IN" &&
    order.status === "COMPLETED" &&
    Boolean(order.servedByName);
  const currentIdx = ORDER_TRACKER_STEPS.indexOf(
    order.status as (typeof ORDER_TRACKER_STEPS)[number]
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-lg space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div
            className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${
              isCancelled
                ? "bg-rose-100 text-rose-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            {isCancelled ? (
              <XCircle className="h-6 w-6" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>

          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isCancelled
              ? "Order Cancelled"
              : isTakeaway
              ? "Take-Away Pickup Code"
              : "Dine-In Order"}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            {order.orderNumber}
          </h1>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {isTakeaway ? (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" />
                  Show this code at the pickup counter
                </>
              ) : (
                <>
                  <Utensils className="h-3.5 w-3.5 text-emerald-600" />
                  Serving directly to Table {order.tableNumber}
                </>
              )}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                order.paymentStatus === "PAID"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <Receipt className="h-3 w-3" />
              {order.paymentStatus}
            </span>
          </div>

          {!isCancelled && (
            <div className="mt-6 grid grid-cols-5 gap-1.5">
              {ORDER_TRACKER_STEPS.map((step, idx) => {
                const reached = currentIdx >= idx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`h-2 rounded-full ${
                        reached ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                    <p
                      className={`mt-1.5 text-[10px] font-semibold ${
                        reached ? "text-emerald-700" : "text-slate-400"
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.status === "READY" && order.paymentStatus === "UNPAID" && (
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              Your order is ready! Please bring your printed bill to the cashier for payment.
            </p>
          )}

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            {order.status === "PREPARING" ? (
              <ChefHat className="h-4 w-4 text-amber-600" />
            ) : (
              <Clock className="h-4 w-4 text-slate-400" />
            )}
            Live updates enabled
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Order Summary</h2>
          <div className="mt-3 space-y-2.5 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <div>
                  <span className="text-slate-800">
                    <strong>{item.quantity}×</strong> {item.name}
                  </span>
                  {item.modifiers.length > 0 && (
                    <p className="text-xs text-slate-500">
                      {item.modifiers.map((m) => m.optionName).join(", ")}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium text-slate-900">
                  {item.lineTotalFormatted}
                </span>
              </div>
            ))}
          </div>

          {order.customerNote && (
            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong>Note:</strong> {order.customerNote}
            </p>
          )}

          <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{order.subtotalFormatted}</span>
            </div>
            {order.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service Charge</span>
                <span>{order.serviceChargeFormatted}</span>
              </div>
            )}
            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{order.taxFormatted}</span>
              </div>
            )}
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{order.discountFormatted}</span>
              </div>
            )}
            {order.tip && (
              <div className="flex justify-between text-amber-700">
                <span>
                  Waiter Tip{order.servedByName ? ` (${order.servedByName})` : ""}
                </span>
                <span>{order.tip.amountFormatted}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 text-base font-bold text-slate-900">
              <span>Total</span>
              <span>
                {order.tip
                  ? formatMoney(order.totalAmount + order.tip.amount, order.currencyCode)
                  : order.totalFormatted}
              </span>
            </div>
          </div>
        </div>

        {canTip && (
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            {order.tip ? (
              <div className="text-center">
                <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Heart className="h-5 w-5 fill-emerald-600" />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Thank you for tipping {order.servedByName}!
                </h2>
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  {order.tip.amountFormatted}
                </p>
                {order.tip.note && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                    &ldquo;{order.tip.note}&rdquo;
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleTipSubmit} className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Heart className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Leave a Tip for {order.servedByName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Enjoyed the service? 100% of your tip goes directly to your waiter.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TIP_PRESETS.map((amt) => {
                    const active = !customTip.trim() && selectedTip === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setSelectedTip(amt);
                          setCustomTip("");
                          setTipError(null);
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? "border-amber-600 bg-amber-50 text-amber-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        Rp {amt.toLocaleString("id-ID")}
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Custom Amount (IDR)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      value={customTip}
                      onChange={(e) => {
                        setCustomTip(e.target.value);
                        setTipError(null);
                      }}
                      placeholder="e.g. 15000"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Note (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={tipNote}
                      onChange={(e) => setTipNote(e.target.value)}
                      placeholder="Great service, thank you!"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                {tipError && (
                  <p className="text-xs font-medium text-rose-600">{tipError}</p>
                )}

                <button
                  type="submit"
                  disabled={tipSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  <Heart className="h-4 w-4" />
                  {tipSubmitting
                    ? "Sending Tip..."
                    : `Send Tip (Rp ${(
                        (customTip.trim() ? Number(customTip) : selectedTip) || 0
                      ).toLocaleString("id-ID")})`}
                </button>
              </form>
            )}
          </div>
        )}

        <Link
          href="/menu"
          className="block w-full rounded-xl border border-slate-300 bg-white py-3 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Order More Items
        </Link>
      </div>
    </main>
  );
}
