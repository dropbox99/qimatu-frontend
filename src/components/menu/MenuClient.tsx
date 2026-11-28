"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Lock,
  LogOut,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Utensils,
} from "lucide-react";
import type { QrSession } from "@/model/auth.model";
import type { CartEntry, MenuCategory, MenuItem } from "@/model/menu.model";
import { endCustomerSession } from "@/services/customer.service";
import { buildCartKey, formatMoney } from "@/utils/common";
import CheckoutModal from "./CheckoutModal";
import InquiryModal from "./InquiryModal";
import ModifierModal from "./ModifierModal";

interface MenuClientProps {
  session: QrSession;
  currencyCode: string;
  categories: MenuCategory[];
}

export default function MenuClient({
  session,
  currencyCode,
  categories,
}: MenuClientProps) {
  const router = useRouter();
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const isTakeaway = session.orderType === "TAKEAWAY";

  const totalCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const estimatedSubtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0),
    [cart]
  );

  function addEntryToCart(item: MenuItem, optionIds: string[], qtyToAdd: number) {
    const key = buildCartKey(item.id, optionIds);
    const allOptions = item.modifierGroups.flatMap((g) => g.options);
    const chosen = optionIds
      .map((id) => allOptions.find((o) => o.id === id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));

    const modifiersDelta = chosen.reduce((sum, o) => sum + o.priceDelta, 0);
    const unitPrice = item.basePrice + modifiersDelta;
    const labels = chosen.map((o) => o.name);

    setCart((prev) => {
      const idx = prev.findIndex((e) => e.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qtyToAdd };
        return next;
      }
      return [
        ...prev,
        {
          key,
          item,
          selectedOptionIds: [...optionIds],
          selectedOptionLabels: labels,
          unitPrice,
          quantity: qtyToAdd,
        },
      ];
    });
  }

  function updateEntryQty(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
        .filter((e) => e.quantity > 0)
    );
  }

  function removeEntry(key: string) {
    setCart((prev) => prev.filter((e) => e.key !== key));
  }

  function handleItemAddClick(item: MenuItem) {
    if (!item.isAvailable) return;
    setCustomizingItem(item);
  }

  async function handleEndSession() {
    await endCustomerSession();
    router.push("/scan-required");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isTakeaway
                    ? "bg-indigo-100 text-indigo-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {isTakeaway ? (
                  <>
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Take-Away Order
                  </>
                ) : (
                  <>
                    <Utensils className="h-3.5 w-3.5" />
                    Table {session.tableNumber} • Dine-In
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <Lock className="h-3 w-3" />
              {isTakeaway
                ? "Verified Take-Away QR session — pickup code issued after checkout"
                : `Automatically locked to Table ${session.tableNumber}${
                    session.tableDisplayName ? ` (${session.tableDisplayName})` : ""
                  }`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInquiryOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <BellRing className="h-3.5 w-3.5" />
              Ask Staff
            </button>
            <button
              onClick={handleEndSession}
              title="End QR session"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-8 px-4 py-6">
        {categories.map((category) => (
          <section key={category.id}>
            <div className="mb-3">
              <h2 className="text-lg font-bold text-slate-900">{category.name}</h2>
              {category.description && (
                <p className="text-xs text-slate-500">{category.description}</p>
              )}
            </div>
            <div className="space-y-3">
              {category.items.map((item) => {
                const itemEntries = cart.filter((e) => e.item.id === item.id);
                const itemTotalQty = itemEntries.reduce((s, e) => s + e.quantity, 0);
                const simpleEntry =
                  item.modifierGroups.length === 0 ? itemEntries[0] : undefined;

                return (
                  <div
                    key={item.id}
                    onClick={() => item.isAvailable && setCustomizingItem(item)}
                    className={`flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition ${
                      item.isAvailable
                        ? "cursor-pointer hover:border-slate-300"
                        : "opacity-55"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      {item.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-900">{item.name}</h3>
                          {!item.isAvailable && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                              Sold Out
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {item.basePriceFormatted}
                          </p>
                          {item.modifierGroups.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <SlidersHorizontal className="h-3 w-3" />
                              Customizable
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!item.isAvailable ? (
                        <span className="text-xs font-medium text-slate-400">Unavailable</span>
                      ) : simpleEntry ? (
                        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 p-1">
                          <button
                            type="button"
                            onClick={() => updateEntryQty(simpleEntry.key, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-100"
                            aria-label={`Remove one ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center text-sm font-semibold">
                            {simpleEntry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateEntryQty(simpleEntry.key, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm hover:bg-slate-800"
                            aria-label={`Add one ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleItemAddClick(item)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {itemTotalQty > 0 ? `Add (${itemTotalQty})` : "Add"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {totalCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-4 backdrop-blur">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-slate-800"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                View Order ({totalCount} {totalCount === 1 ? "item" : "items"})
              </span>
              <span>{formatMoney(estimatedSubtotal, currencyCode)}</span>
            </button>
          </div>
        </div>
      )}

      {customizingItem && (
        <ModifierModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onConfirm={(optionIds, qty) => {
            addEntryToCart(customizingItem, optionIds, qty);
            setCustomizingItem(null);
          }}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          session={session}
          currencyCode={currencyCode}
          cart={cart}
          estimatedSubtotal={estimatedSubtotal}
          onRemoveEntry={removeEntry}
          onClose={() => setCheckoutOpen(false)}
          onOrderCreated={(orderNumber) => router.push(`/order/${orderNumber}`)}
        />
      )}

      {inquiryOpen && (
        <InquiryModal session={session} onClose={() => setInquiryOpen(false)} />
      )}
    </div>
  );
}
