"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { PrintJobRecord } from "@/model/order.model";
import { escapeHtml, formatMoney, svgToDataUrl } from "@/utils/common";

interface BillReceiptModalProps {
  printJob: PrintJobRecord;
  onClose: () => void;
}

export default function BillReceiptModal({
  printJob,
  onClose,
}: BillReceiptModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const receipt = printJob.payloadJson;
  const currency = receipt.currencyCode || "IDR";
  const orderChannel =
    receipt.orderType === "DINE_IN" && receipt.tableNumber
      ? `DINE-IN (Table ${receipt.tableNumber})`
      : "TAKE-AWAY";

  function handleBrowserPrint() {
    const win = window.open("", "_blank", "width=360,height=640");
    if (!win) return;

    const itemsHtml = receipt.items
      .map((item) => {
        const modsHtml = item.modifiers
          .map(
            (m) =>
              `<div class="mod"><span>+ ${escapeHtml(m.optionName)}</span><span>${
                m.priceDelta > 0
                  ? `+${escapeHtml(formatMoney(m.priceDelta * item.quantity, currency))}`
                  : ""
              }</span></div>`
          )
          .join("");
        const noteHtml = item.specialInstructions
          ? `<div class="mod">Note: ${escapeHtml(item.specialInstructions)}</div>`
          : "";
        return `
          <div class="row item">
            <span>${item.quantity}x ${escapeHtml(item.name)}</span>
            <span>${escapeHtml(formatMoney(item.lineTotal, currency))}</span>
          </div>
          ${modsHtml}
          ${noteHtml}
        `;
      })
      .join("");

    const footerHtml = receipt.footerText
      ? receipt.footerText
          .split("\n")
          .map((line) => `<div>${escapeHtml(line)}</div>`)
          .join("")
      : "";

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Bill ${escapeHtml(receipt.orderNumber)}</title>
          <style>
            @page { margin: 4mm; }
            body {
              font-family: "Courier New", Courier, monospace;
              width: 280px;
              margin: 0 auto;
              padding: 12px 8px;
              font-size: 12px;
              color: #0f172a;
              line-height: 1.45;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .title { font-size: 16px; font-weight: bold; }
            .divider { border-top: 1px dashed #64748b; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; gap: 8px; }
            .item { font-weight: bold; margin-top: 4px; }
            .mod { display: flex; justify-content: space-between; padding-left: 10px; font-size: 11px; color: #475569; }
            .total { font-size: 15px; font-weight: bold; margin-top: 4px; }
            .footer { text-align: center; font-size: 11px; margin-top: 10px; color: #334155; }
          </style>
        </head>
        <body>
          <div class="center">
            <div class="title">${escapeHtml(receipt.cafeName)}</div>
            ${receipt.address ? `<div>${escapeHtml(receipt.address)}</div>` : ""}
            ${receipt.phone ? `<div>${escapeHtml(receipt.phone)}</div>` : ""}
          </div>
          <div class="divider"></div>
          <div class="center bold">${
            receipt.jobType === "PAYMENT_RECEIPT"
              ? "*** PAYMENT RECEIPT / PAID ***"
              : "*** CUSTOMER BILL / STRUK ***"
          }</div>
          <div class="divider"></div>
          <div class="row"><span>Order:</span><span class="bold">${escapeHtml(receipt.orderNumber)}</span></div>
          <div class="row"><span>Type:</span><span>${escapeHtml(orderChannel)}</span></div>
          ${
            receipt.customerName
              ? `<div class="row"><span>Guest:</span><span>${escapeHtml(receipt.customerName)}</span></div>`
              : ""
          }
          <div class="row"><span>Time:</span><span>${escapeHtml(
            new Date(receipt.createdAt).toLocaleString("id-ID", {
              hour12: false,
              dateStyle: "short",
              timeStyle: "short",
            })
          )}</span></div>
          <div class="divider"></div>
          ${itemsHtml}
          <div class="divider"></div>
          <div class="row"><span>Subtotal</span><span>${escapeHtml(formatMoney(receipt.subtotalAmount, currency))}</span></div>
          ${
            receipt.serviceChargeAmount > 0
              ? `<div class="row"><span>${escapeHtml(receipt.serviceChargeLabel)}</span><span>${escapeHtml(
                  formatMoney(receipt.serviceChargeAmount, currency)
                )}</span></div>`
              : ""
          }
          ${
            receipt.taxAmount > 0
              ? `<div class="row"><span>${escapeHtml(receipt.taxLabel)}</span><span>${escapeHtml(
                  formatMoney(receipt.taxAmount, currency)
                )}</span></div>`
              : ""
          }
          ${
            receipt.discountAmount > 0
              ? `<div class="row"><span>Discount</span><span>-${escapeHtml(
                  formatMoney(receipt.discountAmount, currency)
                )}</span></div>`
              : ""
          }
          ${
            (receipt.tipAmount ?? 0) > 0
              ? `<div class="row"><span>${escapeHtml(
                  receipt.tipWaiterName ? `Waiter Tip (${receipt.tipWaiterName})` : "Waiter Tip"
                )}</span><span>${escapeHtml(formatMoney(receipt.tipAmount!, currency))}</span></div>`
              : ""
          }
          <div class="divider"></div>
          <div class="row total"><span>TOTAL</span><span>${escapeHtml(formatMoney(receipt.totalAmount, currency))}</span></div>
          ${
            receipt.payQrSvg
              ? `<div class="divider"></div>
                 <div class="center" style="margin: 8px 0;">
                   <div style="font-size: 10px; font-weight: bold; margin-bottom: 4px;">SCAN TO TIP &amp; PAY AT TABLE</div>
                   <img src="${svgToDataUrl(receipt.payQrSvg)}" alt="Scan to Tip and Pay" style="width: 130px; height: 130px;" />
                 </div>`
              : ""
          }
          <div class="divider"></div>
          <div class="footer">${footerHtml}</div>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 m-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
    >
      <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Bill Receipt Preview</h3>
            <p className="text-[11px] text-slate-500">
              ESC/POS status:{" "}
              <span className="font-semibold text-emerald-700">{printJob.status}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Thermal Paper Preview */}
        <div className="my-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 font-mono text-xs text-slate-800">
          <div className="text-center">
            <p className="text-sm font-bold text-slate-950">{receipt.cafeName}</p>
            {receipt.address && <p className="text-[11px] text-slate-600">{receipt.address}</p>}
            {receipt.phone && <p className="text-[11px] text-slate-600">{receipt.phone}</p>}
          </div>

          <div className="my-2.5 border-t border-dashed border-slate-300" />

          <div className="space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Order:</span>
              <span className="font-bold text-slate-900">{receipt.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Type:</span>
              <span>{orderChannel}</span>
            </div>
            {receipt.customerName && (
              <div className="flex justify-between">
                <span className="text-slate-500">Guest:</span>
                <span>{receipt.customerName}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Time:</span>
              <span>
                {new Date(receipt.createdAt).toLocaleString("id-ID", {
                  hour12: false,
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </span>
            </div>
          </div>

          <div className="my-2.5 border-t border-dashed border-slate-300" />

          <div className="space-y-1.5">
            {receipt.items.map((item, idx) => (
              <div key={`${item.name}-${idx}`}>
                <div className="flex justify-between gap-2 font-semibold text-slate-900">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="shrink-0">{formatMoney(item.lineTotal, currency)}</span>
                </div>
                {item.modifiers.map((m, mIdx) => (
                  <div
                    key={`${m.optionName}-${mIdx}`}
                    className="flex justify-between pl-3 text-[11px] text-slate-500"
                  >
                    <span>+ {m.optionName}</span>
                    {m.priceDelta > 0 && (
                      <span>+{formatMoney(m.priceDelta * item.quantity, currency)}</span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="my-2.5 border-t border-dashed border-slate-300" />

          <div className="space-y-0.5 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(receipt.subtotalAmount, currency)}</span>
            </div>
            {receipt.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>{receipt.serviceChargeLabel}</span>
                <span>{formatMoney(receipt.serviceChargeAmount, currency)}</span>
              </div>
            )}
            {receipt.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>{receipt.taxLabel}</span>
                <span>{formatMoney(receipt.taxAmount, currency)}</span>
              </div>
            )}
            {receipt.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatMoney(receipt.discountAmount, currency)}</span>
              </div>
            )}
            {(receipt.tipAmount ?? 0) > 0 && (
              <div className="flex justify-between text-amber-800">
                <span>
                  {receipt.tipWaiterName ? `Waiter Tip (${receipt.tipWaiterName})` : "Waiter Tip"}
                </span>
                <span>{formatMoney(receipt.tipAmount!, currency)}</span>
              </div>
            )}
          </div>

          <div className="my-2.5 border-t border-dashed border-slate-300" />

          <div className="flex justify-between text-sm font-extrabold text-slate-950">
            <span>TOTAL</span>
            <span>{formatMoney(receipt.totalAmount, currency)}</span>
          </div>

          {receipt.payQrSvg && (
            <>
              <div className="my-2.5 border-t border-dashed border-slate-300" />
              <div className="flex flex-col items-center gap-1.5 py-1 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Scan to Tip &amp; Pay at Table
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={svgToDataUrl(receipt.payQrSvg)}
                  alt="Scan to Tip and Pay"
                  className="h-32 w-32 rounded-lg border border-slate-200 bg-white p-1"
                />
                <p className="text-[10px] text-slate-500">GoPay • QRIS • Virtual Account</p>
              </div>
            </>
          )}

          {receipt.footerText && (
            <>
              <div className="my-2.5 border-t border-dashed border-slate-300" />
              <p className="whitespace-pre-line text-center text-[10px] text-slate-500">
                {receipt.footerText}
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBrowserPrint}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
