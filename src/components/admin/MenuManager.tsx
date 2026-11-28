"use client";

import { useCallback, useEffect, useState } from "react";
import { ImageIcon, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import type {
  AdminMenuCategory,
  AdminMenuItem,
  AdminModifierGroup,
} from "@/model/inquiry.model";
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuItem,
  fetchAdminMenu,
  updateMenuItem,
  type MenuItemFormPayload,
} from "@/services/menu.service";
import { SkeletonBox, TableBodySkeletonRows } from "@/components/ui/Skeleton";
import { PREP_STATIONS, type PrepStation } from "@/utils/constants";
import { useStaff } from "./StaffAuthGate";

const EMPTY_FORM = (defaultCategoryId: string): MenuItemFormPayload => ({
  categoryId: defaultCategoryId,
  sku: "",
  name: "",
  description: "",
  basePrice: 30000,
  imageUrl: null,
  prepStation: "BARISTA",
  prepTimeMinutes: 5,
  isAvailable: true,
  availableForDineIn: true,
  availableForTakeaway: true,
  modifierGroupIds: [],
});

export default function MenuManager() {
  const { permissions } = useStaff();
  const [categories, setCategories] = useState<AdminMenuCategory[]>([]);
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<AdminModifierGroup[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MenuItemFormPayload>(() => EMPTY_FORM(""));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    try {
      const data = await fetchAdminMenu();
      if (!data) return;
      setCategories(data.categories);
      setItems(data.items);
      setModifierGroups(data.modifierGroups);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  function openCreateModal() {
    const defaultCatId =
      selectedCategoryId !== "ALL" ? selectedCategoryId : categories[0]?.id ?? "";
    setEditingId(null);
    setForm(EMPTY_FORM(defaultCatId));
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(item: AdminMenuItem) {
    setEditingId(item.id);
    setForm({
      categoryId: item.categoryId,
      sku: item.sku ?? "",
      name: item.name,
      description: item.description,
      basePrice: item.basePrice,
      imageUrl: item.imageUrl ?? null,
      prepStation: item.prepStation,
      prepTimeMinutes: item.prepTimeMinutes,
      isAvailable: item.isAvailable,
      availableForDineIn: item.availableForDineIn,
      availableForTakeaway: item.availableForTakeaway,
      modifierGroupIds: [...item.modifierGroupIds],
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setError(null);
    const res = await createMenuCategory({ name: newCategoryName });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setNewCategoryName("");
    await loadMenu();
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error("Invalid image file."));
          img.onload = () => {
            const maxDim = 800;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("Canvas not supported."));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process image.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload: MenuItemFormPayload = {
      ...form,
      sku: form.sku?.trim() || null,
      name: form.name.trim(),
      description: form.description?.trim() ?? "",
      imageUrl: form.imageUrl?.trim() || null,
    };

    const res = editingId
      ? await updateMenuItem(editingId, payload)
      : await createMenuItem(payload);

    if (!res.ok) {
      setError(res.message);
      return;
    }
    setModalOpen(false);
    await loadMenu();
  }

  async function handleQuickToggle(
    item: AdminMenuItem,
    field: "isAvailable" | "availableForDineIn" | "availableForTakeaway"
  ) {
    setBusyId(item.id);
    setError(null);
    try {
      const res = await updateMenuItem(item.id, { [field]: !item[field] });
      if (!res.ok) setError(res.message);
      await loadMenu();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteItem(item: AdminMenuItem) {
    if (!confirm(`Delete "${item.name}"?`)) return;
    setBusyId(item.id);
    setError(null);
    try {
      const res = await deleteMenuItem(item.id);
      if (!res.ok) setError(res.message);
      await loadMenu();
    } finally {
      setBusyId(null);
    }
  }

  function toggleModifierGroup(groupId: string) {
    setForm((prev) => ({
      ...prev,
      modifierGroupIds: prev.modifierGroupIds.includes(groupId)
        ? prev.modifierGroupIds.filter((id) => id !== groupId)
        : [...prev.modifierGroupIds, groupId],
    }));
  }

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const visibleItems =
    selectedCategoryId === "ALL"
      ? items
      : items.filter((i) => i.categoryId === selectedCategoryId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Menu Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add or edit dishes, manage prices, toggle Sold Out status, and control Dine-In / Take-Away availability.
          </p>
        </div>

        {permissions.canEditMenu && (
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleAddCategory} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category..."
                className="w-40 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                + Category
              </button>
            </form>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Menu Item
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>
      )}

      {/* Category Filter Pills */}
      {loading ? (
        <div className="flex flex-wrap gap-2">
          <SkeletonBox className="h-7 w-16 rounded-full" />
          <SkeletonBox className="h-7 w-24 rounded-full" />
          <SkeletonBox className="h-7 w-28 rounded-full" />
          <SkeletonBox className="h-7 w-20 rounded-full" />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              selectedCategoryId === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            All ({items.length})
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  selectedCategoryId === cat.id
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Items Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Station</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Channels</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <TableBodySkeletonRows rows={6} cols={7} />
            ) : (
            visibleItems.map((item) => (
              <tr key={item.id} className={!item.isAvailable ? "bg-slate-50/60 opacity-70" : ""}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-300">
                        <ImageIcon className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      {item.description && (
                        <div className="max-w-xs truncate text-xs text-slate-500">
                          {item.description}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {categoryNameById.get(item.categoryId) ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {item.prepStation}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {item.basePriceFormatted}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!permissions.canEditMenu || busyId === item.id}
                      onClick={() => handleQuickToggle(item, "availableForDineIn")}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold disabled:cursor-default ${
                        item.availableForDineIn
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-400 line-through"
                      }`}
                    >
                      Dine-In
                    </button>
                    <button
                      type="button"
                      disabled={!permissions.canEditMenu || busyId === item.id}
                      onClick={() => handleQuickToggle(item, "availableForTakeaway")}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold disabled:cursor-default ${
                        item.availableForTakeaway
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-slate-100 text-slate-400 line-through"
                      }`}
                    >
                      Take-Away
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={!permissions.canEditMenu || busyId === item.id}
                    onClick={() => handleQuickToggle(item, "isAvailable")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold disabled:cursor-default ${
                      item.isAvailable
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-rose-100 text-rose-700 hover:bg-rose-200"
                    }`}
                  >
                    {item.isAvailable ? "Available" : "Sold Out"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  {permissions.canEditMenu ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        title="Edit item"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDeleteItem(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">View only</span>
                  )}
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Item Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[1px]"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? "Edit Menu Item" : "New Menu Item"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Item Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Price (IDR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Prep Station</label>
                  <select
                    value={form.prepStation}
                    onChange={(e) =>
                      setForm({ ...form, prepStation: e.target.value as PrepStation })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {PREP_STATIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    SKU (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.sku ?? ""}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="e.g. ESP-04"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={form.description ?? ""}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Menu Photo (Optional)
                  </label>
                  <div className="mt-1.5 space-y-2">
                    <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
                      {form.imageUrl ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={form.imageUrl}
                            alt="Preview"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, imageUrl: null })}
                            className="absolute right-2 top-2 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-900"
                          >
                            Remove
                          </button>
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-400">
                          <ImageIcon className="h-7 w-7" />
                          <span className="text-xs">Upload a photo or paste an image URL</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5" />
                        Upload Photo
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="url"
                        value={
                          form.imageUrl && !form.imageUrl.startsWith("data:")
                            ? form.imageUrl
                            : ""
                        }
                        onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                        placeholder="Or paste https://... image URL"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                  />
                  Available in stock
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.availableForDineIn}
                    onChange={(e) => setForm({ ...form, availableForDineIn: e.target.checked })}
                  />
                  Dine-In
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.availableForTakeaway}
                    onChange={(e) => setForm({ ...form, availableForTakeaway: e.target.checked })}
                  />
                  Take-Away
                </label>
              </div>

              {modifierGroups.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="mb-2 text-xs font-semibold text-slate-700">Modifier Groups</p>
                  <div className="flex flex-wrap gap-2">
                    {modifierGroups.map((g) => {
                      const active = form.modifierGroupIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleModifierGroup(g.id)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            active
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {g.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {editingId ? "Save Changes" : "Create Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
