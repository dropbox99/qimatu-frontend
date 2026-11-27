"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageSquare, ShoppingBag, User, Utensils } from "lucide-react";
import { CardsGridSkeleton } from "@/components/ui/Skeleton";
import type { CustomerInquiry } from "@/model/inquiry.model";
import { fetchAdminInquiries } from "@/services/inquiry.service";
import {
  API_ENDPOINTS,
  INQUIRY_STATUSES,
  INQUIRY_TYPE_LABELS,
  type InquiryStatus,
} from "@/utils/constants";

export default function FeedbackBoard() {
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "">("");
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFeedback = useCallback(async () => {
    try {
      const list = await fetchAdminInquiries(statusFilter);
      setInquiries(list);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadFeedback();
    const es = new EventSource(API_ENDPOINTS.adminEvents);
    const refresh = () => loadFeedback();
    es.addEventListener("inquiry.created", refresh);
    es.addEventListener("inquiry.updated", refresh);
    return () => es.close();
  }, [loadFeedback]);

  const unresolvedCount = inquiries.filter((i) => i.status !== "RESOLVED").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Feedbacks</h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor live guest feedbacks and waiter replies (only the assigned waiter can reply).
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
          {unresolvedCount} Unresolved
        </span>
      </div>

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

        {loading ? (
          <CardsGridSkeleton count={4} />
        ) : inquiries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <MessageSquare className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">No guest feedbacks yet</p>
            <p className="mt-1 text-xs text-slate-500">
              When guests tap &ldquo;Ask Staff&rdquo; from the menu, their feedback appears here in
              real time.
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
                    <div className="flex flex-wrap items-center gap-1.5">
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
                      {inq.assignedWaiterName && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
                          <User className="h-3 w-3" />
                          Waiter: {inq.assignedWaiterName}
                        </span>
                      )}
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

                <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  {inq.staffReply ? (
                    <div className="space-y-1">
                      <p>
                        <strong className="text-slate-800">Waiter Reply:</strong> {inq.staffReply}
                      </p>
                      {inq.status === "RESOLVED" && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolved{inq.resolvedByName ? ` by ${inq.resolvedByName}` : ""}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="italic text-slate-400">
                      Awaiting reply from {inq.assignedWaiterName ?? "assigned waiter"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
