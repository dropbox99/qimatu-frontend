"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageSquare, Send, Utensils, X } from "lucide-react";
import type { CustomerInquiry } from "@/model/inquiry.model";
import { fetchAdminInquiries, updateAdminInquiry } from "@/services/inquiry.service";
import {
  API_ENDPOINTS,
  INQUIRY_STATUSES,
  INQUIRY_TYPE_LABELS,
  type InquiryStatus,
} from "@/utils/constants";

export default function WaiterFeedbackDrawer() {
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "">("");
  const [items, setItems] = useState<CustomerInquiry[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const all = await fetchAdminInquiries("");
    setOpenCount(all.filter((i) => i.status === "OPEN").length);
    setItems(statusFilter ? all.filter((i) => i.status === statusFilter) : all);
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
    const es = new EventSource(API_ENDPOINTS.adminEvents);
    const refresh = () => loadAll();
    es.addEventListener("inquiry.created", refresh);
    es.addEventListener("inquiry.updated", refresh);
    return () => es.close();
  }, [loadAll]);

  async function handleUpdate(inq: CustomerInquiry, nextStatus: InquiryStatus) {
    setBusyId(inq.id);
    try {
      await updateAdminInquiry(inq.id, {
        status: nextStatus,
        staffReply: replies[inq.id] ?? inq.staffReply ?? undefined,
      });
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      {/* Floating icon-only Feedback button (bottom-right, like Database button) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open personal table feedbacks"
        title="My Table Feedbacks"
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg ring-1 ring-white/10 transition hover:scale-105 hover:bg-slate-800"
      >
        <span className="relative inline-flex">
          <MessageSquare className="h-5 w-5" />
          {openCount > 0 && (
            <span
              aria-label={`${openCount} open feedbacks`}
              className="absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-slate-900"
            />
          )}
        </span>
      </button>

      {/* Chat-style slide-over sidebar panel */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My Table Feedbacks"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-sm font-bold">My Table Feedbacks</h2>
                <p className="text-[11px] text-slate-300">
                  Personal messages from tables you checked in
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Close feedback panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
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
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Chat Thread List */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <MessageSquare className="h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No table feedbacks yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  When a guest scans a table QR code from your screen and sends feedback, it will
                  appear here.
                </p>
              </div>
            ) : (
              items.map((inq) => (
                <div
                  key={inq.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <Utensils className="h-3 w-3" />
                        TABLE {inq.tableNumber ?? "—"}
                      </span>
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        {INQUIRY_TYPE_LABELS[inq.type]}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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

                  {/* Guest message bubble */}
                  <div className="mt-3 rounded-xl rounded-tl-sm bg-slate-100 px-3 py-2 text-xs text-slate-800">
                    {inq.customerName && (
                      <p className="mb-0.5 text-[10px] font-bold text-slate-500">
                        {inq.customerName}
                      </p>
                    )}
                    <p>{inq.message}</p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {new Date(inq.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {/* Waiter reply bubble (if already replied) */}
                  {inq.staffReply && (
                    <div className="mt-2 ml-6 rounded-xl rounded-tr-sm bg-slate-900 px-3 py-2 text-xs text-white">
                      <p className="mb-0.5 text-[10px] font-semibold text-slate-300">Your reply</p>
                      <p>{inq.staffReply}</p>
                    </div>
                  )}

                  {/* Reply controls */}
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5">
                    {inq.status !== "RESOLVED" ? (
                      <>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={replies[inq.id] ?? inq.staffReply ?? ""}
                            onChange={(e) =>
                              setReplies((prev) => ({ ...prev, [inq.id]: e.target.value }))
                            }
                            placeholder="Reply to guest..."
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          {inq.status === "OPEN" && (
                            <button
                              type="button"
                              disabled={busyId === inq.id}
                              onClick={() => handleUpdate(inq, "IN_PROGRESS")}
                              className="flex-1 rounded-lg border border-amber-300 bg-amber-50 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Acknowledge
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === inq.id}
                            onClick={() => handleUpdate(inq, "RESOLVED")}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                          >
                            <Send className="h-3 w-3" />
                            Send &amp; Resolve
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolved
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}
