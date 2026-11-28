"use client";

import { useCallback, useEffect, useState } from "react";
import { SkeletonBox, TableBodySkeletonRows } from "@/components/ui/Skeleton";
import type { OrderInquiryResponse } from "@/model/inquiry.model";
import { fetchOrderInquiry } from "@/services/inquiry.service";
import {
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_STATUSES,
  type OrderStatus,
  type OrderType,
  type PaymentStatus,
} from "@/utils/constants";

export default function SalesInquiryBoard() {
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus | "">("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const [orderType, setOrderType] = useState<OrderType | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [orderReport, setOrderReport] = useState<OrderInquiryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrderInquiry = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOrderInquiry({
        search,
        status: orderStatus,
        paymentStatus,
        orderType,
        dateFrom,
        dateTo,
      });
      if (data) setOrderReport(data);
    } finally {
      setLoading(false);
    }
  }, [search, orderStatus, paymentStatus, orderType, dateFrom, dateTo]);

  useEffect(() => {
    loadOrderInquiry();
  }, [loadOrderInquiry]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Order &amp; Sales Inquiry</h1>
        <p className="mt-1 text-sm text-slate-500">
          Search past and active orders and review revenue summaries.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-4">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">Search</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, guest name, table..."
            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">Channel</label>
          <select
            value={orderType}
            onChange={(e) => setOrderType(e.target.value as OrderType | "")}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Channels</option>
            {ORDER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "DINE_IN" ? "Dine-In" : "Take-Away"}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Order Status
          </label>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value as OrderStatus | "")}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
            Payment Status
          </label>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus | "")}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Payments</option>
            {PAYMENT_STATUSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-3">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500">To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
          />
        </div>

        {(search || orderType || orderStatus || paymentStatus || dateFrom || dateTo) && (
          <div className="flex items-end sm:col-span-2 lg:col-span-6 lg:justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setOrderType("");
                setOrderStatus("");
                setPaymentStatus("");
                setDateFrom("");
                setDateTo("");
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Matched Orders</p>
          {loading && !orderReport ? (
            <SkeletonBox className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {orderReport?.summary.totalOrders ?? 0}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-emerald-700">
            Paid Revenue {orderReport ? `(${orderReport.summary.paidOrders})` : ""}
          </p>
          {loading && !orderReport ? (
            <SkeletonBox className="mt-2 h-8 w-28" />
          ) : (
            <p className="mt-1 text-2xl font-extrabold text-emerald-900">
              {orderReport?.summary.paidRevenueFormatted ?? "Rp 0"}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-amber-700">
            Unpaid Balance {orderReport ? `(${orderReport.summary.unpaidOrders})` : ""}
          </p>
          {loading && !orderReport ? (
            <SkeletonBox className="mt-2 h-8 w-28" />
          ) : (
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {orderReport?.summary.unpaidRevenueFormatted ?? "Rp 0"}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Gross Sales</p>
          {loading && !orderReport ? (
            <SkeletonBox className="mt-2 h-8 w-28" />
          ) : (
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {orderReport?.summary.grossRevenueFormatted ?? "Rp 0"}
            </p>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !orderReport ? (
              <TableBodySkeletonRows rows={6} cols={6} />
            ) : (
              <>
                {(orderReport?.orders ?? []).map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{order.orderNumber}</div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(order.createdAt).toLocaleString()}
                        {order.customerName ? ` • ${order.customerName}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {order.orderType === "TAKEAWAY" ? "TAKE-AWAY" : `Table ${order.tableNumber}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {order.items.map((it) => `${it.quantity}× ${it.name}`).join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                          order.paymentStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {order.totalFormatted}
                    </td>
                  </tr>
                ))}
                {(orderReport?.orders.length ?? 0) === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                      No matching orders found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
