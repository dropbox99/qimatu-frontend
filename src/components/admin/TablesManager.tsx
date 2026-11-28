"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plug,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X,
} from "lucide-react";
import type {
  ActiveTakeawayOrder,
  QrRotationInfo,
  TableQr,
  TakeawayQr,
  WaiterOption,
  Zone,
} from "@/model/table.model";
import {
  createAdminMidtransQris,
  createAdminTable,
  createAdminZone,
  deleteAdminZone,
  fetchAdminTables,
  markAdminOrderBillHanded,
  payAdminOrderCash,
  printAdminOrderBill,
  rotateAdminQrCode,
  rotateAllAdminQrCodes,
  updateAdminOrderStatus,
  updateAdminTableStatus,
  type AdminMidtransQrisPayload,
} from "@/services/admin.service";
import type { PrintJobRecord } from "@/model/order.model";
import { API_ENDPOINTS, type OrderType, type TableStatus } from "@/utils/constants";
import { escapeHtml, svgToDataUrl } from "@/utils/common";
import BillReceiptModal from "./BillReceiptModal";
import { SkeletonBox, TablesCardsSkeleton } from "@/components/ui/Skeleton";
import { useStaff } from "./StaffAuthGate";

interface ActiveQrModal {
  title: string;
  subtitle: string;
  orderType: OrderType;
  tableId?: string;
  qrUrl: string | null;
  qrSvg: string | null;
}

const STATUS_BADGE_STYLES: Record<string, string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  OCCUPIED: "bg-amber-100 text-amber-800",
  RESERVED: "bg-indigo-100 text-indigo-800",
  CLEANING: "bg-slate-200 text-slate-700",
};

function formatTableTitle(tableNumber: string): string {
  return /^table\b/i.test(tableNumber.trim()) ? tableNumber.trim() : `Table ${tableNumber}`;
}

function formatCleaningRemaining(cleaningEndsAt: string | null | undefined, nowMs: number): string {
  if (!cleaningEndsAt) return "Cleaning";
  const remainingSec = Math.max(0, Math.ceil((new Date(cleaningEndsAt).getTime() - nowMs) / 1000));
  if (remainingSec <= 0) return "Finishing...";
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s left`;
}

export default function TablesManager() {
  const { staff, permissions, subscribeAdminEvents } = useStaff();
  const isCashier = staff.role === "CASHIER";
  const [zones, setZones] = useState<Zone[]>([]);
  const [tables, setTables] = useState<TableQr[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTakeawayOrders, setActiveTakeawayOrders] = useState<ActiveTakeawayOrder[]>([]);
  const [takeaway, setTakeaway] = useState<TakeawayQr | null>(null);
  const [waiters, setWaiters] = useState<WaiterOption[]>([]);
  const [qrRotation, setQrRotation] = useState<QrRotationInfo | null>(null);
  const [simulateModal, setSimulateModal] = useState<{
    tableNumber: string;
    qrUrl: string;
  } | null>(null);
  const [selectedSimulateWaiterId, setSelectedSimulateWaiterId] = useState<string>("");
  const [selectedZoneId, setSelectedZoneId] = useState<string>("ALL");

  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableDisplayName, setNewTableDisplayName] = useState("");
  const [newCapacity, setNewCapacity] = useState(4);
  const [newZoneId, setNewZoneId] = useState("");
  const [newHasPowerOutlet, setNewHasPowerOutlet] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [qrModal, setQrModal] = useState<ActiveQrModal | null>(null);
  const [billModalJob, setBillModalJob] = useState<PrintJobRecord | null>(null);
  const [qrisModal, setQrisModal] = useState<
    (AdminMidtransQrisPayload & { paid?: boolean }) | null
  >(null);
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneDescription, setNewZoneDescription] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadData = useCallback(async () => {
    try {
      const data = await fetchAdminTables();
      if (!data) return;
      setZones(data.zones);
      setTables(data.tables);
      setActiveTakeawayOrders(data.activeTakeawayOrders ?? []);
      setTakeaway(data.takeaway);
      setWaiters(data.waiters ?? []);
      setQrRotation(data.qrRotation ?? null);

      setQrModal((prev) => {
        if (!prev) return null;
        if (prev.orderType === "TAKEAWAY") {
          return { ...prev, qrUrl: data.takeaway.qrUrl, qrSvg: data.takeaway.qrSvg };
        }
        const updated = data.tables.find((t) => t.id === prev.tableId);
        return updated ? { ...prev, qrUrl: updated.qrUrl, qrSvg: updated.qrSvg } : prev;
      });

      setQrisModal((prev) => {
        if (!prev || prev.paid) return prev;
        const stillUnpaidTable = data.tables.some(
          (t) => t.activeOrder?.id === prev.orderId && t.activeOrder.paymentStatus === "UNPAID"
        );
        const stillUnpaidTakeaway = (data.activeTakeawayOrders ?? []).some(
          (o) => o.id === prev.orderId && o.paymentStatus === "UNPAID"
        );
        if (!stillUnpaidTable && !stillUnpaidTakeaway) {
          return { ...prev, paid: true };
        }
        return prev;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    const unsubscribe = subscribeAdminEvents(
      ["table.updated", "order.created", "order.status_changed", "order.paid"],
      loadData
    );

    const pollTimer = setInterval(loadData, 15_000);
    return () => {
      unsubscribe();
      clearInterval(pollTimer);
    };
  }, [loadData, subscribeAdminEvents]);

  useEffect(() => {
    const hasCleaning = tables.some((t) => t.status === "CLEANING");
    if (!hasCleaning) return;
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [tables]);

  async function handleAddZone(e: React.FormEvent) {
    e.preventDefault();
    if (!newZoneName.trim()) return;
    setError(null);
    setNotice(null);
    const result = await createAdminZone({
      name: newZoneName,
      description: newZoneDescription,
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNewZoneName("");
    setNewZoneDescription("");
    setNotice("New floor zone created.");
    await loadData();
  }

  async function handleDeleteZone(zone: Zone) {
    if (!confirm(`Delete zone "${zone.name}"?`)) return;
    setError(null);
    setNotice(null);
    const result = await deleteAdminZone(zone.id);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (selectedZoneId === zone.id) setSelectedZoneId("ALL");
    setNotice(`Deleted zone "${zone.name}".`);
    await loadData();
  }

  async function handleAddTable(e: React.FormEvent) {
    e.preventDefault();
    if (!newTableNumber.trim()) {
      setError("Please enter a table number (e.g. T04).");
      return;
    }
    setError(null);
    setNotice(null);
    setBusyId("ADD_TABLE");
    try {
      const result = await createAdminTable({
        tableNumber: newTableNumber,
        displayName: newTableDisplayName,
        capacity: newCapacity,
        zoneId: newZoneId || null,
        hasPowerOutlet: newHasPowerOutlet,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      const createdNum = newTableNumber.trim();
      setNewTableNumber("");
      setNewTableDisplayName("");
      setNewCapacity(4);
      setNewZoneId("");
      setNewHasPowerOutlet(false);
      setTableModalOpen(false);
      setNotice(`Table "${createdNum}" created with a fresh QR code.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(tableId: string, status: TableStatus) {
    setBusyId(tableId);
    setError(null);
    try {
      await updateAdminTableStatus(tableId, status);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRotate(orderType: OrderType, tableId?: string) {
    setBusyId(tableId || "TAKEAWAY");
    try {
      await rotateAdminQrCode(orderType, tableId);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRotateAll() {
    if (!confirm("Rotate QR codes for ALL tables and Take-Away now? Active guest QR sessions will be closed.")) {
      return;
    }
    setBusyId("ROTATE_ALL");
    setError(null);
    setNotice(null);
    try {
      const result = await rotateAllAdminQrCodes();
      if (result) {
        setNotice(`Rotated ${result.rotatedTables} table QRs + Take-Away QR.`);
        await loadData();
      } else {
        setError("Failed to rotate all QR codes.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handlePrintOrderBill(orderId: string, orderNumber: string) {
    setBusyId(orderId);
    setNotice(null);
    setError(null);
    try {
      const printJob = await printAdminOrderBill(orderId);
      if (printJob) {
        setBillModalJob(printJob);
        setNotice(`Bill for ${orderNumber} generated (${printJob.status}).`);
        await loadData();
      } else {
        setError(`Could not print bill for ${orderNumber}.`);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkOrderServed(orderId: string, orderNumber: string) {
    setBusyId(orderId);
    setNotice(null);
    setError(null);
    try {
      const res = await updateAdminOrderStatus(orderId, "SERVED", {
        servedConfirmed: true,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Order ${orderNumber} marked SERVED — waiting for guest confirmation.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCompleteOnGuestBehalf(orderId: string, orderNumber: string) {
    setBusyId(orderId);
    setNotice(null);
    setError(null);
    try {
      const res = await updateAdminOrderStatus(orderId, "COMPLETED", {
        servedConfirmed: true,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Order ${orderNumber} completed on guest's behalf.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkBillHanded(orderId: string, orderNumber: string) {
    setBusyId(orderId);
    setNotice(null);
    setError(null);
    try {
      const res = await markAdminOrderBillHanded(orderId);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setNotice(`Bill handed for ${orderNumber} — cashier payment unlocked.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleGenerateQris(orderId: string) {
    setBusyId(orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await createAdminMidtransQris(orderId);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setQrisModal({ ...res.qris, paid: false });
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkOrderPaid(orderId: string, orderNumber: string) {
    setBusyId(orderId);
    setNotice(null);
    setError(null);
    try {
      await payAdminOrderCash(orderId);
      setNotice(`Order ${orderNumber} marked as PAID.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  function handlePrintQr(modal: ActiveQrModal) {
    if (!modal.qrSvg) return;
    const win = window.open("", "_blank", "width=420,height=540");
    if (!win) return;
    const safeTitle = escapeHtml(modal.title);
    const safeSubtitle = escapeHtml(modal.subtitle);
    const qrImgSrc = svgToDataUrl(modal.qrSvg);
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${safeTitle} — QR Code</title>
          <style>
            body { font-family: system-ui, sans-serif; text-align: center; padding: 32px; color: #0f172a; }
            h1 { margin: 0 0 6px; font-size: 22px; }
            p { margin: 0 0 20px; font-size: 13px; color: #475569; }
            .qr { display: inline-block; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; }
            .qr img { display: block; width: 240px; height: 240px; }
          </style>
        </head>
        <body>
          <h1>${safeTitle}</h1>
          <p>${safeSubtitle}</p>
          <div class="qr"><img src="${qrImgSrc}" alt="${safeTitle} QR Code" /></div>
          <p style="margin-top:16px;font-size:11px;">Scan to view menu &amp; order</p>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  const zoneNameById = new Map(zones.map((z) => [z.id, z.name]));
  const visibleTables =
    selectedZoneId === "ALL"
      ? tables
      : tables.filter((t) => t.zoneId === selectedZoneId);

  return (
    <div className="space-y-6">
      {/* Header & Add Table (Admin Only) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Floor &amp; Tables</h1>
          <p className="mt-1 text-sm text-slate-500">
            {permissions.isReadOnly
              ? "Live read-only floor status overview."
              : permissions.canPrintBill && !permissions.canReserveTable
              ? "Live table availability — print bills and process payments for occupied tables."
              : permissions.canReserveTable && !permissions.canManageTablesAndQr
              ? "Live table availability — reserve tables for incoming phone reservations."
              : "Manage table status, seating, and printable QR signage."}
          </p>
        </div>

        {permissions.canManageTablesAndQr && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setTableModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Table
            </button>
            <button
              type="button"
              disabled={busyId === "ROTATE_ALL"}
              onClick={handleRotateAll}
              title={
                qrRotation
                  ? `Auto-rotates daily at ${String(qrRotation.rotationHour).padStart(2, "0")}:00. Next: ${new Date(qrRotation.nextRotationAt).toLocaleString()}`
                  : "Rotate all QR codes now"
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${busyId === "ROTATE_ALL" ? "animate-spin" : ""}`} />
              Rotate All QRs
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* Take-Away Counter Banner (Admin & Cashier) */}
      {(permissions.canManageTablesAndQr || permissions.canShowTakeawayQr) && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Take-Away Counter</h2>
              <p className="text-xs text-slate-600">
                Dedicated to-go ordering channel separate from dine-in tables.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {permissions.canManageTablesAndQr && takeaway?.qrUrl && (
              <a
                href={takeaway.qrUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Test Take-Away Menu
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                setQrModal({
                  title: "Take-Away Counter",
                  subtitle: "Scan at the counter for to-go pickup orders",
                  orderType: "TAKEAWAY",
                  qrUrl: takeaway?.qrUrl ?? null,
                  qrSvg: takeaway?.qrSvg ?? null,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50"
            >
              <QrCode className="h-3.5 w-3.5" />
              Show QR
            </button>
          </div>
        </section>
      )}

      {/* Active Take-Away Bills (Cashier & Admin) */}
      {(permissions.canPrintBill || permissions.canPayOrder) && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShoppingBag className="h-4 w-4 text-indigo-600" />
            Take-Away Bills ({activeTakeawayOrders.length})
          </h2>

          {activeTakeawayOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-5 text-center text-xs text-slate-500">
              No active Take-Away orders waiting for billing.
            </div>
          ) : (
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeTakeawayOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                          <ShoppingBag className="h-3 w-3" />
                          TAKE-AWAY
                        </span>
                        <h3 className="mt-1 text-base font-extrabold text-slate-900">
                          {ord.orderNumber}
                        </h3>
                        {ord.customerName && (
                          <p className="text-xs text-slate-500">{ord.customerName}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {ord.status}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            ord.paymentStatus === "PAID"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="font-medium text-slate-500">Total</span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {ord.totalFormatted}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {permissions.canPrintBill && (
                      <button
                        type="button"
                        disabled={
                          busyId === ord.id ||
                          (ord.status !== "READY" && ord.status !== "COMPLETED")
                        }
                        title={
                          ord.status !== "READY" && ord.status !== "COMPLETED"
                            ? "Available once the order is READY"
                            : "Print customer bill"
                        }
                        onClick={() => handlePrintOrderBill(ord.id, ord.orderNumber)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Bill
                      </button>
                    )}
                    {permissions.canPayOrder && ord.paymentStatus === "UNPAID" && (
                      <button
                        type="button"
                        disabled={
                          busyId === ord.id ||
                          (ord.status !== "READY" && ord.status !== "COMPLETED")
                        }
                        title={
                          ord.status !== "READY" && ord.status !== "COMPLETED"
                            ? "Available once the order is READY"
                            : "Mark order as paid"
                        }
                        onClick={() => handleMarkOrderPaid(ord.id, ord.orderNumber)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Zone Filter Pills */}
      {loading ? (
        <div className="flex flex-wrap items-center gap-2">
          <SkeletonBox className="h-8 w-28 rounded-full" />
          <SkeletonBox className="h-8 w-24 rounded-full" />
          <SkeletonBox className="h-8 w-28 rounded-full" />
          <SkeletonBox className="h-8 w-24 rounded-full" />
        </div>
      ) : (zones.length > 0 || permissions.canManageTablesAndQr) && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedZoneId("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              selectedZoneId === "ALL"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            All Zones ({tables.length})
          </button>
          {zones.map((z) => {
            const count = tables.filter((t) => t.zoneId === z.id).length;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZoneId(z.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  selectedZoneId === z.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {z.name} ({count})
              </button>
            );
          })}
          {permissions.canManageTablesAndQr && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setZoneModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-500 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Manage Zones
            </button>
          )}
        </div>
      )}

      {/* Dine-In Tables Grid */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
          <Utensils className="h-4 w-4 text-emerald-600" />
          Dine-In Tables {!loading && `(${visibleTables.length})`}
        </h2>

        {loading ? (
          <TablesCardsSkeleton count={6} />
        ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleTables.map((table) => {
            const title = formatTableTitle(table.tableNumber);
            const subtitle = [
              table.zoneId ? zoneNameById.get(table.zoneId) : null,
              table.displayName,
            ]
              .filter(Boolean)
              .join(" • ");
            const activeOrder = table.activeOrder ?? null;
            const isQrLocked = table.status === "OCCUPIED" || table.status === "CLEANING";
            const qrLockReason =
              table.status === "CLEANING"
                ? "QR code is locked while table is being cleaned"
                : "QR code is locked while table is occupied";

            return (
              <div
                key={table.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE_STYLES[table.status] ?? "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {table.status}
                    </span>
                  </div>

                  {/* Seating + Power Outlet + Status Controls (Hidden for Cashier) */}
                  {!isCashier && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {table.capacity} seats
                        </span>
                        {table.hasPowerOutlet && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                            title="Power outlet available at this table"
                          >
                            <Plug className="h-3 w-3" />
                            Power
                          </span>
                        )}
                      </div>

                      {table.status === "AVAILABLE" && permissions.canReserveTable && (
                        <button
                          type="button"
                          disabled={busyId === table.id}
                          onClick={() => handleStatusChange(table.id, "RESERVED")}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                        >
                          <CalendarCheck className="h-3.5 w-3.5" />
                          Reserve
                        </button>
                      )}

                      {table.status === "RESERVED" && permissions.canReserveTable && (
                        <button
                          type="button"
                          disabled={busyId === table.id}
                          onClick={() => handleStatusChange(table.id, "AVAILABLE")}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          Release
                        </button>
                      )}

                      {table.status === "OCCUPIED" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          {activeOrder ? activeOrder.orderNumber : "Active order"}
                        </span>
                      )}

                      {table.status === "OCCUPIED" && !activeOrder && (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            PAID
                          </span>
                          {(permissions.canReserveTable || permissions.canManageTablesAndQr) && (
                            <button
                              type="button"
                              disabled={busyId === table.id}
                              onClick={() => handleStatusChange(table.id, "CLEANING")}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              <Sparkles className="h-3 w-3" />
                              Guest Left → Clean
                            </button>
                          )}
                        </div>
                      )}

                      {table.status === "CLEANING" && (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                            <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                            {formatCleaningRemaining(table.cleaningEndsAt, nowMs)}
                          </span>
                          {permissions.canReserveTable && (
                            <button
                              type="button"
                              disabled={busyId === table.id}
                              onClick={() => handleStatusChange(table.id, "AVAILABLE")}
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Ready Now
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Waiter & Admin: Serve READY Order (READY -> SERVED) */}
                  {activeOrder &&
                    activeOrder.status === "READY" &&
                    permissions.canCompleteServedOrder && (() => {
                      const isAssignedToAnotherWaiter =
                        staff.role === "SERVER" &&
                        Boolean(activeOrder.assignedWaiterStaffId) &&
                        activeOrder.assignedWaiterStaffId !== staff.id;

                      if (isAssignedToAnotherWaiter) {
                        return (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">
                              {activeOrder.orderNumber} is READY
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Handled by{" "}
                              <strong>{activeOrder.assignedWaiterName ?? "another waiter"}</strong>
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-900">
                              {activeOrder.orderNumber} is READY
                            </span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Deliver to Table
                            </span>
                          </div>
                          {activeOrder.assignedWaiterName && (
                            <p className="mt-1 text-[11px] font-medium text-emerald-800/80">
                              Assigned waiter: {activeOrder.assignedWaiterName}
                            </p>
                          )}

                          <button
                            type="button"
                            disabled={busyId === activeOrder.id}
                            onClick={() =>
                              handleMarkOrderServed(activeOrder.id, activeOrder.orderNumber)
                            }
                            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Served to Table
                          </button>
                        </div>
                      );
                    })()}

                  {/* Waiter & Admin: SERVED Order Waiting for Guest Confirmation + Fallback */}
                  {activeOrder &&
                    activeOrder.status === "SERVED" &&
                    permissions.canCompleteServedOrder && (() => {
                      const isAssignedToAnotherWaiter =
                        staff.role === "SERVER" &&
                        Boolean(activeOrder.assignedWaiterStaffId) &&
                        activeOrder.assignedWaiterStaffId !== staff.id;

                      return (
                        <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-indigo-900">
                              {activeOrder.orderNumber} is SERVED
                            </span>
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                              Awaiting Guest
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-indigo-800/80">
                            Waiting for guest to confirm receipt on their phone.
                          </p>
                          {!isAssignedToAnotherWaiter && (
                            <button
                              type="button"
                              disabled={busyId === activeOrder.id}
                              onClick={() =>
                                handleCompleteOnGuestBehalf(
                                  activeOrder.id,
                                  activeOrder.orderNumber
                                )
                              }
                              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-50 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Complete on Guest&apos;s Behalf
                            </button>
                          )}
                        </div>
                      );
                    })()}

                  {/* Waiter & Admin: Hand Printed Bill to Guest (Unlocks Cashier Payment) */}
                  {activeOrder &&
                    activeOrder.status === "COMPLETED" &&
                    activeOrder.paymentStatus === "UNPAID" &&
                    !activeOrder.billHandedAt &&
                    permissions.canCompleteServedOrder && (() => {
                      const isAssignedToAnotherWaiter =
                        staff.role === "SERVER" &&
                        Boolean(activeOrder.assignedWaiterStaffId) &&
                        activeOrder.assignedWaiterStaffId !== staff.id;

                      if (isAssignedToAnotherWaiter) {
                        return (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">
                              {activeOrder.orderNumber} completed — Bill pending handoff
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Handled by{" "}
                              <strong>{activeOrder.assignedWaiterName ?? "another waiter"}</strong>
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-900">
                              {activeOrder.orderNumber} — Order Confirmed
                            </span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Hand Bill
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-emerald-800/80">
                            Hand the printed bill to the guest to unlock cashier payment.
                          </p>
                          <button
                            type="button"
                            disabled={busyId === activeOrder.id}
                            onClick={() =>
                              handleMarkBillHanded(activeOrder.id, activeOrder.orderNumber)
                            }
                            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Bill Handed to Guest
                          </button>
                        </div>
                      );
                    })()}

                  {/* Cashier & Admin Billing Controls on Occupied Tables */}
                  {activeOrder && (permissions.canPrintBill || permissions.canPayOrder) && (() => {
                    const isCompleted = activeOrder.status === "COMPLETED";
                    const isBillHanded = Boolean(activeOrder.billHandedAt);
                    const canProcessPayment = isCompleted && isBillHanded;

                    return (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800">
                              {activeOrder.orderNumber}
                            </span>
                            {activeOrder.preferredPaymentMethod && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  activeOrder.preferredPaymentMethod === "QRIS"
                                    ? "bg-sky-100 text-sky-800"
                                    : "bg-emerald-100 text-emerald-800"
                                }`}
                              >
                                Prefers {activeOrder.preferredPaymentMethod}
                              </span>
                            )}
                          </div>
                          <span className="font-extrabold text-slate-900">
                            {activeOrder.totalFormatted}
                          </span>
                        </div>
                        {(activeOrder.tipAmount ?? 0) > 0 && activeOrder.tipFormatted && (
                          <p className="mt-1 text-[11px] font-medium text-amber-800">
                            Includes waiter tip: {activeOrder.tipFormatted}
                          </p>
                        )}
                        {!isCompleted ? (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Waiting for guest to confirm &amp; complete order before printing bill.
                          </p>
                        ) : !isBillHanded && activeOrder.paymentStatus === "UNPAID" ? (
                          <p className="mt-1 text-[11px] text-amber-800">
                            Print bill &amp; wait for waiter to hand it to guest before payment.
                          </p>
                        ) : null}
                        <div className="mt-2 flex items-center gap-2">
                          {permissions.canPrintBill && (
                            <button
                              type="button"
                              disabled={busyId === activeOrder.id || !isCompleted}
                              title={
                                !isCompleted
                                  ? "Available once the guest confirms and completes the order"
                                  : "Print final customer bill"
                              }
                              onClick={() =>
                                handlePrintOrderBill(activeOrder.id, activeOrder.orderNumber)
                              }
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Print Bill
                            </button>
                          )}
                          {permissions.canPayOrder && activeOrder.paymentStatus === "UNPAID" && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === activeOrder.id || !canProcessPayment}
                                title={
                                  !isCompleted
                                    ? "Available once the guest confirms the order (COMPLETED)"
                                    : !isBillHanded
                                    ? "Waiting for waiter to hand the bill to the guest"
                                    : "Show live Midtrans QRIS for customer to scan"
                                }
                                onClick={() => handleGenerateQris(activeOrder.id)}
                                className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                                  activeOrder.preferredPaymentMethod === "QRIS"
                                    ? "bg-sky-600 text-white hover:bg-sky-700"
                                    : "border border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100"
                                }`}
                              >
                                <QrCode className="h-3.5 w-3.5" />
                                QRIS
                              </button>
                              <button
                                type="button"
                                disabled={busyId === activeOrder.id || !canProcessPayment}
                                title={
                                  !isCompleted
                                    ? "Available once the guest confirms the order (COMPLETED)"
                                    : !isBillHanded
                                    ? "Waiting for waiter to hand the bill to the guest"
                                    : "Mark order as paid (Cash)"
                                }
                                onClick={() =>
                                  handleMarkOrderPaid(activeOrder.id, activeOrder.orderNumber)
                                }
                                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                                  activeOrder.preferredPaymentMethod === "CASH"
                                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                    : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                }`}
                              >
                                <Banknote className="h-3.5 w-3.5" />
                                Mark Paid
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* QR & Scan Actions (disabled while table is OCCUPIED or CLEANING) */}
                {(permissions.canManageTablesAndQr || permissions.canShowDineInQr) && (
                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      disabled={isQrLocked}
                      title={isQrLocked ? qrLockReason : `Show QR code for ${title}`}
                      onClick={() =>
                        setQrModal({
                          title,
                          subtitle: subtitle || `Dine-In • ${table.capacity} seats`,
                          orderType: "DINE_IN",
                          tableId: table.id,
                          qrUrl: table.qrUrl,
                          qrSvg: table.qrSvg,
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Show QR
                    </button>

                    {permissions.canManageTablesAndQr &&
                      table.qrUrl &&
                      (isQrLocked ? (
                        <button
                          type="button"
                          disabled
                          title={qrLockReason}
                          className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-400"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Simulate Scan
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSimulateWaiterId(waiters[0]?.id ?? "");
                            setSimulateModal({
                              tableNumber: title,
                              qrUrl: table.qrUrl!,
                            });
                          }}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Simulate Scan
                        </button>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* On-Demand QR Code Modal */}
      {qrModal &&
        (permissions.canManageTablesAndQr ||
          (qrModal.orderType === "DINE_IN" && permissions.canShowDineInQr) ||
          (qrModal.orderType === "TAKEAWAY" && permissions.canShowTakeawayQr)) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{qrModal.title}</h3>
                <p className="text-xs text-slate-500">{qrModal.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {qrModal.qrSvg ? (
              <div className="mx-auto my-5 flex w-fit justify-center rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={svgToDataUrl(qrModal.qrSvg)}
                  alt={`${qrModal.title} QR Code`}
                  className="h-60 w-60"
                />
              </div>
            ) : (
              <p className="my-10 text-center text-xs text-slate-400">
                No active QR code cached yet.
                {permissions.canManageTablesAndQr
                  ? " Click Rotate to generate a new printable code."
                  : " Ask an admin to generate one."}
              </p>
            )}

            {permissions.canManageTablesAndQr ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                {qrModal.qrSvg && (
                  <button
                    type="button"
                    onClick={() => handlePrintQr(qrModal)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print QR
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === (qrModal.tableId || "TAKEAWAY")}
                  onClick={() => handleRotate(qrModal.orderType, qrModal.tableId)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      busyId === (qrModal.tableId || "TAKEAWAY") ? "animate-spin" : ""
                    }`}
                  />
                  Rotate QR
                </button>
              </div>
            ) : (
              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setQrModal(null)}
                  className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {billModalJob && (
        <BillReceiptModal
          printJob={billModalJob}
          onClose={() => setBillModalJob(null)}
        />
      )}

      {/* Add Table Modal (Admin Only) */}
      {tableModalOpen && permissions.canManageTablesAndQr && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add New Table</h3>
                <p className="text-xs text-slate-500">
                  A unique QR code will be generated automatically for this table.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTableModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddTable} className="mt-4 space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Table Number *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newTableNumber}
                    onChange={(e) => setNewTableNumber(e.target.value)}
                    placeholder="e.g., T04"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Seat Capacity *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={30}
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Floor Zone
                </label>
                <select
                  value={newZoneId}
                  onChange={(e) => setNewZoneId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                >
                  <option value="">No Zone</option>
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Display Name (Optional)
                </label>
                <input
                  type="text"
                  value={newTableDisplayName}
                  onChange={(e) => setNewTableDisplayName(e.target.value)}
                  placeholder="e.g., Window Corner 4"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newHasPowerOutlet}
                  onChange={(e) => setNewHasPowerOutlet(e.target.checked)}
                />
                Has power outlet
              </label>

              {error && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setTableModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === "ADD_TABLE"}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {busyId === "ADD_TABLE" ? "Creating..." : "Create Table"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Floor Zones Modal (Admin Only) */}
      {zoneModalOpen && permissions.canManageTablesAndQr && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Floor Zones</h3>
                <p className="text-xs text-slate-500">
                  Create new seating zones or remove unused ones.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddZone} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Zone Name *</label>
                <input
                  type="text"
                  required
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  placeholder="e.g., VIP Lounge, Rooftop, 2nd Floor"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newZoneDescription}
                  onChange={(e) => setNewZoneDescription(e.target.value)}
                  placeholder="e.g., Quiet workspace with AC"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Create Zone
              </button>
            </form>

            {error && (
              <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Existing Zones ({zones.length})
              </p>
              <div className="space-y-2">
                {zones.map((z) => {
                  const tableCount = tables.filter((t) => t.zoneId === z.id).length;
                  return (
                    <div
                      key={z.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{z.name}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {tableCount} {tableCount === 1 ? "table" : "tables"}
                          {z.description ? ` • ${z.description}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={tableCount > 0}
                        onClick={() => handleDeleteZone(z)}
                        title={
                          tableCount > 0
                            ? "Cannot delete a zone with tables assigned"
                            : `Delete ${z.name}`
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Simulate QR Scan Modal (Admin picks which Waiter checked in the guest) */}
      {simulateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Simulate Scan — {simulateModal.tableNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Choose which waiter is handling this table so guest feedback routes to them.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimulateModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Assigned Waiter
                </label>
                <select
                  value={selectedSimulateWaiterId}
                  onChange={(e) => setSelectedSimulateWaiterId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {waiters.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (@{w.username})
                    </option>
                  ))}
                  <option value="">No Waiter (Unassigned)</option>
                </select>
                {waiters.length === 0 && (
                  <p className="mt-1 text-[11px] text-amber-700">
                    No active Waiter accounts found. Create one in Staff to test per-waiter
                    feedback.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setSimulateModal(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <a
                  href={
                    selectedSimulateWaiterId
                      ? `${simulateModal.qrUrl}?w=${encodeURIComponent(selectedSimulateWaiterId)}`
                      : simulateModal.qrUrl
                  }
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setSimulateModal(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Simulated Scan
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Midtrans Dynamic QRIS Payment Modal (Cashier & Admin) */}
      {qrisModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Midtrans QRIS — {qrisModal.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Customer scans with GoPay, OVO, DANA, or any Bank QRIS app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrisModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {qrisModal.paid ? (
              <div className="my-8 flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <p className="mt-3 text-base font-bold text-slate-900">Payment Received!</p>
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  {qrisModal.amountFormatted}
                </p>
              </div>
            ) : (
              <div className="my-5 flex flex-col items-center text-center">
                <p className="text-xl font-extrabold text-slate-900">
                  {qrisModal.amountFormatted}
                </p>
                {qrisModal.qrSvg ? (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={svgToDataUrl(qrisModal.qrSvg)}
                      alt={`Midtrans QRIS for ${qrisModal.orderNumber}`}
                      className="h-56 w-56"
                    />
                  </div>
                ) : qrisModal.qrUrl ? (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrisModal.qrUrl}
                      alt={`Midtrans QRIS for ${qrisModal.orderNumber}`}
                      className="h-56 w-56"
                    />
                  </div>
                ) : null}
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  <Clock className="h-3.5 w-3.5" />
                  Waiting for customer payment...
                </p>
              </div>
            )}

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setQrisModal(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
