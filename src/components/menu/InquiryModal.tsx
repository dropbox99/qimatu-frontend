"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, CheckCircle2, Clock, Send, X } from "lucide-react";
import type { QrSession } from "@/model/auth.model";
import type { CustomerInquiry } from "@/model/inquiry.model";
import {
  fetchCustomerInquiries,
  submitCustomerInquiry,
} from "@/services/inquiry.service";
import {
  INQUIRY_TYPES,
  INQUIRY_TYPE_LABELS,
  type InquiryType,
} from "@/utils/constants";

interface InquiryModalProps {
  session: QrSession;
  onClose: () => void;
}

const DEFAULT_MESSAGES: Record<InquiryType, string> = {
  CALL_STAFF: "Please send staff to our table.",
  REQUEST_BILL: "Could we have our bill please?",
  QUESTION: "",
  COMPLAINT: "",
  OTHER: "",
};

export default function InquiryModal({ session, onClose }: InquiryModalProps) {
  const [type, setType] = useState<InquiryType>("CALL_STAFF");
  const [customerName, setCustomerName] = useState(session.customerName ?? "");
  const [message, setMessage] = useState(DEFAULT_MESSAGES.CALL_STAFF);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);
  const [history, setHistory] = useState<CustomerInquiry[]>([]);

  const loadHistory = useCallback(async () => {
    const list = await fetchCustomerInquiries();
    setHistory(list);
  }, []);

  useEffect(() => {
    loadHistory();
    const timer = setInterval(loadHistory, 6000);
    return () => clearInterval(timer);
  }, [loadHistory]);

  function handleSelectType(nextType: InquiryType) {
    setType(nextType);
    if (!message.trim() || Object.values(DEFAULT_MESSAGES).includes(message)) {
      setMessage(DEFAULT_MESSAGES[nextType]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    setSentNotice(false);
    try {
      const result = await submitCustomerInquiry({ type, customerName, message });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSentNotice(true);
      setMessage("");
      await loadHistory();
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Ask Staff / Call Service</h2>
              <p className="text-xs text-slate-500">
                {session.orderType === "TAKEAWAY"
                  ? "Take-Away Counter Inquiry"
                  : `Table ${session.tableNumber}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {INQUIRY_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleSelectType(t)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  type === t
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {INQUIRY_TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Your Name (Optional)
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g., Andre"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Message</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about allergens, request extra utensils, call a waiter..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {sentNotice && (
            <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              Request sent! Our staff has been notified.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !message.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Sending..." : "Send to Staff"}
          </button>
        </form>

        {history.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Requests
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">
                      {INQUIRY_TYPE_LABELS[item.type]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === "RESOLVED"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.status === "IN_PROGRESS"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {item.status === "RESOLVED" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{item.message}</p>
                  {item.staffReply && (
                    <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-slate-800">
                      <strong>Staff Reply:</strong> {item.staffReply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
