"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Coins, Heart, RefreshCw, Star, TrendingUp, Users } from "lucide-react";
import { useStaff } from "@/components/admin/StaffAuthGate";
import { SkeletonBox, TableBodySkeletonRows } from "@/components/ui/Skeleton";
import type { TipAccumulationResponse } from "@/model/tip.model";
import { fetchTipAccumulation } from "@/services/tip.service";

export default function TipsDashboard() {
  const { staff } = useStaff();
  const isWaiter = staff.role === "SERVER";

  const [data, setData] = useState<TipAccumulationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadTips = useCallback(async () => {
    setLoading(true);
    const res = await fetchTipAccumulation({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    });
    if (res) setData(res);
    setLoading(false);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadTips();
  }, [loadTips]);

  function handleReset() {
    setDateFrom("");
    setDateTo("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isWaiter ? "My Accumulated Tips" : "Waiter Tips Accumulation"}
          </h1>
          <p className="text-sm text-slate-500">
            {isWaiter
              ? `Personal tip earnings for ${staff.name}.`
              : "Overview of accumulated customer tips across all waiters."}
          </p>
        </div>

        <button
          onClick={loadTips}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Calendar className="h-3 w-3" />
            From Date
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Calendar className="h-3 w-3" />
            To Date
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        {(dateFrom || dateTo) && (
          <button
            onClick={handleReset}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              {isWaiter ? "My Total Tips" : "Total Accumulated Tips"}
            </span>
            <Coins className="h-5 w-5 text-amber-600" />
          </div>
          {loading && !data ? (
            <SkeletonBox className="mt-2.5 h-8 w-32" />
          ) : (
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data?.totalFormatted ?? "Rp 0"}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tips Received
            </span>
            <Heart className="h-5 w-5 text-rose-500" />
          </div>
          {loading && !data ? (
            <SkeletonBox className="mt-2.5 h-8 w-16" />
          ) : (
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data?.totalTipsCount ?? 0}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Average Tip
            </span>
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          {loading && !data ? (
            <SkeletonBox className="mt-2.5 h-8 w-28" />
          ) : (
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {data?.averageFormatted ?? "Rp 0"}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Average Rating
            </span>
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          </div>
          {loading && !data ? (
            <SkeletonBox className="mt-2.5 h-8 w-24" />
          ) : (
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-2xl font-extrabold text-slate-900">
                {data?.averageRating != null ? `${data.averageRating.toFixed(1)} / 5` : "—"}
              </p>
              {data?.ratingCount ? (
                <span className="text-xs text-slate-500">({data.ratingCount})</span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Per-Waiter Breakdown (Admin & Manager only) */}
      {!isWaiter && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="h-4 w-4 text-slate-600" />
            Accumulation by Waiter {!loading && `(${data?.waiters.length ?? 0})`}
          </h2>

          {loading && !data ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="pb-2.5 font-semibold">Waiter</th>
                    <th className="pb-2.5 font-semibold">Username</th>
                    <th className="pb-2.5 text-right font-semibold">Avg Rating</th>
                    <th className="pb-2.5 text-right font-semibold">Tips Count</th>
                    <th className="pb-2.5 text-right font-semibold">Average Tip</th>
                    <th className="pb-2.5 text-right font-semibold">Total Accumulated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <TableBodySkeletonRows rows={3} cols={6} />
                </tbody>
              </table>
            </div>
          ) : !data || data.waiters.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No waiter tips recorded for the selected period yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="pb-2.5 font-semibold">Waiter</th>
                    <th className="pb-2.5 font-semibold">Username</th>
                    <th className="pb-2.5 text-right font-semibold">Avg Rating</th>
                    <th className="pb-2.5 text-right font-semibold">Tips Count</th>
                    <th className="pb-2.5 text-right font-semibold">Average Tip</th>
                    <th className="pb-2.5 text-right font-semibold">Total Accumulated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.waiters.map((w) => (
                    <tr key={w.waiterId} className="hover:bg-slate-50">
                      <td className="py-3 font-semibold text-slate-900">{w.waiterName}</td>
                      <td className="py-3 text-slate-500">@{w.waiterUsername}</td>
                      <td className="py-3 text-right text-slate-700">
                        {w.averageRating != null ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {w.averageRating.toFixed(1)}
                            {w.ratingCount ? (
                              <span className="text-xs font-normal text-slate-400">
                                ({w.ratingCount})
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 text-right text-slate-700">{w.tipCount}</td>
                      <td className="py-3 text-right text-slate-700">{w.averageFormatted}</td>
                      <td className="py-3 text-right font-bold text-amber-700">
                        {w.totalFormatted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Recent Tips Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">
          {isWaiter ? "My Tip History" : "Recent Tips Log"}{" "}
          {!loading && `(${data?.tips.length ?? 0})`}
        </h2>

        {loading && !data ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2.5 font-semibold">Date</th>
                  <th className="pb-2.5 font-semibold">Order</th>
                  <th className="pb-2.5 font-semibold">Table</th>
                  {!isWaiter && <th className="pb-2.5 font-semibold">Waiter</th>}
                  <th className="pb-2.5 font-semibold">Rating</th>
                  <th className="pb-2.5 font-semibold">Guest Note</th>
                  <th className="pb-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <TableBodySkeletonRows rows={4} cols={isWaiter ? 6 : 7} />
              </tbody>
            </table>
          </div>
        ) : !data || data.tips.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No tips found for the selected date range.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2.5 font-semibold">Date</th>
                  <th className="pb-2.5 font-semibold">Order</th>
                  <th className="pb-2.5 font-semibold">Table</th>
                  {!isWaiter && <th className="pb-2.5 font-semibold">Waiter</th>}
                  <th className="pb-2.5 font-semibold">Rating</th>
                  <th className="pb-2.5 font-semibold">Guest Note</th>
                  <th className="pb-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.tips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 font-semibold text-slate-900">{t.orderNumber}</td>
                    <td className="py-3 text-slate-700">
                      {t.tableNumber ? `Table ${t.tableNumber}` : "—"}
                    </td>
                    {!isWaiter && (
                      <td className="py-3 font-medium text-slate-800">{t.waiterName}</td>
                    )}
                    <td className="py-3 text-xs">
                      {t.rating ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {t.rating}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 text-xs italic text-slate-600">
                      {t.note ? `"${t.note}"` : "—"}
                    </td>
                    <td className="py-3 text-right font-bold text-emerald-700">
                      {t.amount > 0 ? t.amountFormatted : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
