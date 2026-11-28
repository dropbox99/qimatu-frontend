"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  CheckCircle2,
  ChefHat,
  Clock,
  History,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import type { OrderDetail } from "@/model/order.model";
import {
  fetchAdminOrders,
  payAdminOrderCash,
  toggleAdminOrderItemPrepared,
  updateAdminOrderStatus,
} from "@/services/admin.service";
import { API_ENDPOINTS, NEXT_ORDER_STATUS, type OrderStatus } from "@/utils/constants";
import { KdsTicketsSkeleton } from "@/components/ui/Skeleton";
import { useStaff } from "./StaffAuthGate";

function canRoleCheckItem(role: string, prepStation: string): boolean {
  if (role === "BARISTA") return prepStation === "BARISTA";
  if (role === "KITCHEN") return prepStation === "KITCHEN" || prepStation === "PASTRY";
  return true;
}

export default function KdsBoard() {
  const { staff, permissions, subscribeAdminEvents } = useStaff();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const list = await fetchAdminOrders();
      if (list) setOrders(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();

    const unsubscribe = subscribeAdminEvents(
      ["order.created", "order.status_changed", "order.paid"],
      loadOrders
    );

    const timer = setInterval(loadOrders, 5000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [loadOrders, subscribeAdminEvents]);

  async function handleStatusChange(id: string, status: OrderStatus) {
    setBusyId(id);
    setError(null);
    try {
      const res = await updateAdminOrderStatus(id, status);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleItem(itemId: string, nextPrepared: boolean) {
    setBusyId(itemId);
    setError(null);
    try {
      const res = await toggleAdminOrderItemPrepared(itemId, nextPrepared);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkPaid(id: string) {
    setBusyId(id);
    try {
      await payAdminOrderCash(id);
      await loadOrders();
    } finally {
      setBusyId(null);
    }
  }

  const activeOrders = orders.filter(
    (order) =>
      order.status !== "CANCELLED" &&
      !(order.status === "COMPLETED" && order.paymentStatus === "PAID")
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kitchen Display System</h1>
          <p className="text-sm text-slate-500">
            Active orders only — completed &amp; paid orders move automatically to Order History.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {permissions.allowedRoutes.includes("/admin/inquiries") && (
            <Link
              href="/admin/inquiries?tab=orders"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              Order History
            </Link>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Clock className="h-3.5 w-3.5" />
            Live Sync
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <KdsTicketsSkeleton count={3} />
      ) : activeOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ChefHat className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">All caught up — no active orders</p>
          <p className="mt-1 text-xs text-slate-500">
            New Dine-In or Take-Away orders appear here live. Completed orders can be recalled in{" "}
            <Link href="/admin/inquiries?tab=orders" className="font-semibold text-slate-800 underline">
              Order History
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeOrders.map((order) => {
            const isTakeaway = order.orderType === "TAKEAWAY";
            const nextStatus = NEXT_ORDER_STATUS[order.status];
            const isBusy = busyId === order.id;
            const preparedCount = order.items.filter((it) => it.isPrepared).length;
            const totalItems = order.items.length;
            const allItemsPrepared = totalItems > 0 && preparedCount === totalItems;
            const blockedByChecklist = nextStatus === "READY" && !allItemsPrepared;

            return (
              <div
                key={order.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm ${
                  order.status === "COMPLETED" || order.status === "CANCELLED"
                    ? "border-slate-200 opacity-65"
                    : isTakeaway
                    ? "border-indigo-300"
                    : "border-emerald-300"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isTakeaway
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {isTakeaway ? (
                          <>
                            <ShoppingBag className="h-3 w-3" /> TAKE-AWAY
                          </>
                        ) : (
                          <>
                            <Utensils className="h-3 w-3" /> TABLE {order.tableNumber}
                          </>
                        )}
                      </span>
                      <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                        {order.orderNumber}
                      </h2>
                      {order.customerName && (
                        <p className="text-xs text-slate-500">{order.customerName}</p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                        {order.status}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          order.paymentStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Item Checklist
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        allItemsPrepared
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {preparedCount}/{totalItems} ready
                    </span>
                  </div>

                  <ul className="mt-2 space-y-2 text-sm">
                    {order.items.map((item) => {
                      const isPreparing = order.status === "PREPARING";
                      const canCheck =
                        permissions.canAdvanceKitchen &&
                        isPreparing &&
                        canRoleCheckItem(staff.role, item.prepStation);
                      const checked = Boolean(item.isPrepared);
                      const stationLocked =
                        permissions.canAdvanceKitchen &&
                        !canRoleCheckItem(staff.role, item.prepStation);

                      return (
                        <li
                          key={item.id}
                          className={`rounded-lg px-2 py-1.5 transition ${
                            checked ? "bg-emerald-50/70 text-slate-500" : "text-slate-800"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <label
                              className={`flex flex-1 items-start gap-2 ${
                                canCheck ? "cursor-pointer" : "cursor-default"
                              }`}
                              title={
                                !isPreparing
                                  ? "Move order to PREPARING before checking off items"
                                  : stationLocked
                                  ? item.prepStation === "BARISTA"
                                    ? "Only Barista can check drinks"
                                    : "Only Kitchen can check food/pastry"
                                  : undefined
                              }
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!canCheck || busyId === item.id}
                                onChange={() => handleToggleItem(item.id, !checked)}
                                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                              />
                              <span className={checked ? "line-through" : ""}>
                                <strong className={checked ? "text-slate-500" : "text-slate-950"}>
                                  {item.quantity}×
                                </strong>{" "}
                                {item.name}
                              </span>
                            </label>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                item.prepStation === "BARISTA"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-orange-100 text-orange-800"
                              }`}
                            >
                              {item.prepStation}
                            </span>
                          </div>
                          {item.modifiers.length > 0 && (
                            <p className="pl-6 text-xs text-slate-500">
                              {item.modifiers.map((m) => m.optionName).join(", ")}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>

                  {order.customerNote && (
                    <p className="mt-3 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      Note: {order.customerNote}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Total</span>
                    <span className="text-sm font-bold text-slate-900">
                      {order.totalFormatted}
                    </span>
                  </div>

                  {permissions.canAdvanceKitchen ? (
                    nextStatus &&
                    (nextStatus !== "COMPLETED" ||
                      (permissions.canCompleteServedOrder && isTakeaway)) ? (
                      <button
                        type="button"
                        disabled={isBusy || blockedByChecklist}
                        onClick={() => handleStatusChange(order.id, nextStatus)}
                        className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {blockedByChecklist
                          ? `Check all items (${preparedCount}/${totalItems}) before READY`
                          : `Mark as ${nextStatus}`}
                      </button>
                    ) : order.status === "READY" ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Ready — Waiting for Waiter
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        {order.status}
                      </div>
                    )
                  ) : (
                    <div className="py-1 text-center text-[11px] font-medium text-slate-400">
                      Read-only view ({order.status})
                    </div>
                  )}

                  {permissions.canPayOrder &&
                    order.paymentStatus === "UNPAID" &&
                    order.status !== "CANCELLED" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleMarkPaid(order.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Mark Paid (Cash)
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
