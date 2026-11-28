"use client";

import { useState } from "react";
import { ImageIcon, Minus, Plus, X } from "lucide-react";
import type { MenuItem, ModifierGroup } from "@/model/menu.model";
import { getDefaultOptionIds } from "@/utils/common";

interface ModifierModalProps {
  item: MenuItem;
  onClose: () => void;
  onConfirm: (selectedOptionIds: string[], quantity: number) => void;
}

export default function ModifierModal({
  item,
  onClose,
  onConfirm,
}: ModifierModalProps) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>(() =>
    getDefaultOptionIds(item)
  );
  const [quantity, setQuantity] = useState(1);

  function toggleModifierOption(group: ModifierGroup, optionId: string) {
    setSelectedOptions((prev) => {
      const groupOptionIds = new Set(group.options.map((o) => o.id));
      if (group.selectionType === "SINGLE") {
        const withoutGroup = prev.filter((id) => !groupOptionIds.has(id));
        if (prev.includes(optionId) && !group.isRequired) {
          return withoutGroup;
        }
        return [...withoutGroup, optionId];
      }

      if (prev.includes(optionId)) {
        return prev.filter((id) => id !== optionId);
      }

      const currentInGroup = prev.filter((id) => groupOptionIds.has(id));
      if (group.maxSelections && currentInGroup.length >= group.maxSelections) {
        return prev;
      }
      return [...prev, optionId];
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
    >
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl">
        {/* Menu Item Image Space */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          {item.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400">
              <ImageIcon className="h-9 w-9" />
              <span className="text-xs font-medium">No photo available</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-slate-700 shadow-sm backdrop-blur hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">{item.name}</h2>
              <span className="shrink-0 text-base font-extrabold text-slate-900">
                {item.basePriceFormatted}
              </span>
            </div>
            {item.description && (
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                {item.description}
              </p>
            )}
          </div>

          {item.modifierGroups.length > 0 && (
            <div className="mt-4 space-y-5">
              {item.modifierGroups.map((group) => (
                <div key={group.id}>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">{group.name}</h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {group.isRequired ? "Required" : "Optional"}
                      {group.selectionType === "MULTIPLE" && group.maxSelections
                        ? ` • Max ${group.maxSelections}`
                        : ""}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {group.options.map((opt) => {
                      const checked = selectedOptions.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!opt.isAvailable}
                          onClick={() => toggleModifierOption(group, opt.id)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                            checked
                              ? "border-slate-900 bg-slate-900/5 font-medium text-slate-900"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          } disabled:opacity-45`}
                        >
                          <span>{opt.name}</span>
                          <span className="text-xs font-semibold text-slate-500">
                            {opt.priceDeltaFormatted}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onConfirm(selectedOptions, quantity)}
              className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Add to Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
