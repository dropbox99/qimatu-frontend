import Link from "next/link";
import { QrCode, ShieldAlert, UtensilsCrossed } from "lucide-react";

export default async function ScanRequiredPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const isInvalid = reason === "invalid";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          {isInvalid ? <ShieldAlert className="h-8 w-8" /> : <QrCode className="h-8 w-8" />}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {isInvalid ? "Invalid or Expired QR Code" : "QR Code Scan Required"}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {isInvalid
            ? "This QR code is no longer active or could not be verified. Please scan the current QR code at your table or at the take-away counter."
            : "Direct access to the ordering menu is restricted. To browse the menu and place an order, please scan the unique QR code on your table or at our take-away counter."}
        </p>

        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-left text-xs text-slate-600 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <UtensilsCrossed className="h-4 w-4 text-amber-600" />
            How ordering works
          </div>
          <p>• <strong>Dine-In:</strong> Scan the QR code on your table so your order goes directly to your seat.</p>
          <p>• <strong>Take-Away:</strong> Scan the dedicated Take-Away QR code at the counter to order to-go and receive a pickup code.</p>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5">
          <Link
            href="/admin/tables"
            className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-slate-700 hover:underline"
          >
            Restaurant Staff? Open QR Manager &amp; Kitchen Display →
          </Link>
        </div>
      </div>
    </main>
  );
}
