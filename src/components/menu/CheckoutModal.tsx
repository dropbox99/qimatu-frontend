"use client";

import { useEffect, useState } from "react";
import { Banknote, QrCode, Trash2, X } from "lucide-react";
import type { QrSession } from "@/model/auth.model";
import type { CartEntry } from "@/model/menu.model";
import type { OrderQuote } from "@/model/order.model";
import { requestOrderQuote, submitCustomerOrder } from "@/services/customer.service";
import { formatMoney } from "@/utils/common";

interface CheckoutModalProps {
  session: QrSession;
  currencyCode: string;
  cart: CartEntry[];
  estimatedSubtotal: number;
  preferredPaymentMethod?: "QRIS" | "CASH" | null;
  onChangePaymentMethod?: (method: "QRIS" | "CASH") => void;
  onRemoveEntry: (key: string) => void;
  onClose: () => void;
  onOrderCreated: (orderNumber: string) => void;
}

export default function CheckoutModal({
  session,
  currencyCode,
  cart,
  estimatedSubtotal,
  preferredPaymentMethod,
  onChangePaymentMethod,
  onRemoveEntry,
  onClose,
  onOrderCreated,
}: CheckoutModalProps) {
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [customerName, setCustomerName] = useState(session.customerName ?? "");
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTakeaway = session.orderType === "TAKEAWAY";

  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      return;
    }

    let cancelled = false;
    async function loadQuote() {
      setQuoteLoading(true);
      try {
        const result = await requestOrderQuote(cart);
        if (!cancelled && result) setQuote(result);
      } catch {
        // fallback to estimated subtotal
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }

    loadQuote();
    return () => {
      cancelled = true;
    };
  }, [cart]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const result = await submitCustomerOrder({
        cart,
        customerName,
        customerNote,
        preferredPaymentMethod: preferredPaymentMethod ?? undefined,
      });
      if (!result.ok) {
        setError(result.message);
        setSubmitting(false);
        return;
      }
      onOrderCreated(result.orderNumber);
    } catch {
      setError("Network error while submitting order.");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Confirm Your Order</h2>
            <p className="text-xs text-slate-500">
              {isTakeaway
                ? "Take-Away Pickup • Packaged to-go"
                : `Dine-In • Delivered directly to Table ${session.tableNumber}`}
            </p>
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
          <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
            {cart.map((entry) => (
              <div key={entry.key} className="flex items-start justify-between gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div>
                    <strong className="text-slate-900">{entry.quantity}×</strong>{" "}
                    <span className="font-medium text-slate-800">{entry.item.name}</span>
                  </div>
                  {entry.selectedOptionLabels.length > 0 && (
                    <p className="text-xs text-slate-500">
                      {entry.selectedOptionLabels.join(", ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">
                    {formatMoney(entry.unitPrice * entry.quantity, currencyCode)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveEntry(entry.key)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    aria-label={`Remove ${entry.item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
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
            <label className="block text-xs font-semibold text-slate-700">
              Kitchen / Barista Note (Optional)
            </label>
            <textarea
              rows={2}
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder="Allergies, extra napkins, less ice..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Preferred Payment at Cashier
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangePaymentMethod?.("QRIS")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  preferredPaymentMethod === "QRIS"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                QRIS
              </button>
              <button
                type="button"
                onClick={() => onChangePaymentMethod?.("CASH")}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  preferredPaymentMethod === "CASH"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Banknote className="h-3.5 w-3.5" />
                Cash
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>
                {quote ? quote.subtotalFormatted : formatMoney(estimatedSubtotal, currencyCode)}
              </span>
            </div>
            {quote && quote.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service Charge</span>
                <span>{quote.serviceChargeFormatted}</span>
              </div>
            )}
            {quote && quote.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{quote.taxFormatted}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 text-base font-bold text-slate-900">
              <span>Total {quoteLoading ? "..." : ""}</span>
              <span>
                {quote ? quote.totalFormatted : formatMoney(estimatedSubtotal, currencyCode)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting
              ? "Sending to Kitchen..."
              : isTakeaway
              ? "Place Take-Away Order"
              : `Place Order for Table ${session.tableNumber}`}
          </button>
        </form>
      </div>
    </div>
  );
}
