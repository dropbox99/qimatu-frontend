"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BellRing,
  CheckCircle2,
  MessageSquare,
  Search,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import type { CustomerInquiry, OrderInquiryResponse } from "@/model/inquiry.model";
import {
  fetchAdminInquiries,
  fetchOrderInquiry,
  updateAdminInquiry,
} from "@/services/inquiry.service";
import {
  API_ENDPOINTS,
  INQUIRY_STATUSES,
  INQUIRY_TYPE_LABELS,
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_STATUSES,
  type InquiryStatus,
  type OrderStatus,
  type OrderType,
  type PaymentStatus,
} from "@/utils/constants";
import { useStaff } from "./StaffAuthGate";

export default function InquiryHub() {
  const { staff, permissions } = useStaff();
  const canViewSalesInquiry = staff.role === "ADMIN" || staff.role === "MANAGER";
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"customer" | "orders">(
    canViewSalesInquiry && searchParams.get("tab") === "orders" ? "orders" : "customer"
  );

  // Customer inquiries state
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "">("");
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Order & Sales inquiry state
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus | "">("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const [orderType, setOrderType] = useState<OrderType | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [orderReport, setOrderReport] = useState<OrderInquiryResponse | null>(null);

  const loadCustomerInquiries = useCallback(async () => {
    const list = await fetchAdminInquiries(statusFilter);
    setInquiries(list);
  }, [statusFilter]);

  const loadOrderInquiry = useCallback(async () => {
    const data = await fetchOrderInquiry({
      search,
      status: orderStatus,
      paymentStatus,
      orderType,
      dateFrom,
      dateTo,
    });
    if (data) setOrderReport(data);
  }, [search, orderStatus, paymentStatus, orderType, dateFrom, dateTo]);

  useEffect(() => {
    loadCustomerInquiries();
    const es = new EventSource(API_ENDPOINTS.adminEvents);
    const refresh = () => loadCustomerInquiries();
    es.addEventListener("inquiry.created", refresh);
    es.addEventListener("inquiry.updated", refresh);
    return () => es.close();
  }, [loadCustomerInquiries]);

  useEffect(() => {
    if (canViewSalesInquiry && tab === "orders") {
      loadOrderInquiry();
    }
  }, [canViewSalesInquiry, tab, loadOrderInquiry]);

  async function handleUpdateInquiry(inquiry: CustomerInquiry, nextStatus: InquiryStatus) {
    setBusyId(inquiry.id);
    try {
      await updateAdminInquiry(inquiry.id, {
        status: nextStatus,
        staffReply: replies[inquiry.id] ?? inquiry.staffReply ?? undefined,
      });
      await loadCustomerInquiries();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {canViewSalesInquiry ? "Guest Feedback & Sales Lookup" : "Guest Feedback"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {canViewSalesInquiry
              ? "View and respond to live guest feedback from tables, and search order/revenue history."
              : "Live guest feedback and table requests from customers."}
          </p>
        </div>

        {canViewSalesInquiry && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTab("customer")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === "customer"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <BellRing className="h-3.5 w-3.5" />
              Guest Feedback ({inquiries.filter((i) => i.status !== "RESOLVED").length})
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === "orders"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              Order &amp; Sales Inquiry
            </button>
          </div>
        )}
      </div>

      {!canViewSalesInquiry || tab === "customer" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                statusFilter === ""
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              All
            </button>
            {INQUIRY_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {inquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <MessageSquare className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">No guest feedback yet</p>
              <p className="mt-1 text-xs text-slate-500">
                When guests tap &ldquo;Ask Staff&rdquo; from the menu, their feedback and requests appear here in real time.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            inq.orderType === "TAKEAWAY"
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {inq.orderType === "TAKEAWAY" ? (
                            <>
                              <ShoppingBag className="h-3 w-3" /> TAKE-AWAY
                            </>
                          ) : (
                            <>
                              <Utensils className="h-3 w-3" /> TABLE {inq.tableNumber}
                            </>
                          )}
                        </span>
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          {INQUIRY_TYPE_LABELS[inq.type]}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          inq.status === "RESOLVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : inq.status === "IN_PROGRESS"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>

                    {inq.customerName && (
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Guest: {inq.customerName}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-slate-800">{inq.message}</p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    {permissions.canRespondInquiries ? (
                      <>
                        <input
                          type="text"
                          value={replies[inq.id] ?? inq.staffReply ?? ""}
                          onChange={(e) =>
                            setReplies((prev) => ({ ...prev, [inq.id]: e.target.value }))
                          }
                          placeholder="Write a reply for the guest..."
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          {inq.status === "OPEN" && (
                            <button
                              type="button"
                              disabled={busyId === inq.id}
                              onClick={() => handleUpdateInquiry(inq, "IN_PROGRESS")}
                              className="flex-1 rounded-lg border border-amber-300 bg-amber-50 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              Acknowledge
                            </button>
                          )}
                          {inq.status !== "RESOLVED" ? (
                            <button
                              type="button"
                              disabled={busyId === inq.id}
                              onClick={() => handleUpdateInquiry(inq, "RESOLVED")}
                              className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                              Send &amp; Resolve
                            </button>
                          ) : (
                            <div className="flex w-full items-center justify-center gap-1 py-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Resolved{inq.resolvedByName ? ` by ${inq.resolvedByName}` : ""}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-slate-500">
                        {inq.staffReply ? (
                          <p>
                            <strong>Reply:</strong> {inq.staffReply}
                          </p>
                        ) : (
                          <span>Read-only view</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Search
              </label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order #, guest name, table..."
                className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Channel
              </label>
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
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                To Date
              </label>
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
          {orderReport && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Matched Orders</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {orderReport.summary.totalOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
                <p className="text-xs font-semibold text-emerald-700">
                  Paid Revenue ({orderReport.summary.paidOrders})
                </p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {orderReport.summary.paidRevenueFormatted}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
                <p className="text-xs font-semibold text-amber-700">
                  Unpaid Balance ({orderReport.summary.unpaidOrders})
                </p>
                <p className="mt-1 text-2xl font-extrabold text-amber-900">
                  {orderReport.summary.unpaidRevenueFormatted}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Gross Sales</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {orderReport.summary.grossRevenueFormatted}
                </p>
              </div>
            </div>
          )}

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
                      {order.orderType === "TAKEAWAY"
                        ? "TAKE-AWAY"
                        : `Table ${order.tableNumber}`}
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
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
