import type { MenuItem } from "@/model/menu.model";

export function getBackendBaseUrl(): string {
  return (process.env.BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "");
}

export function formatMoney(amount: number, currencyCode = "IDR"): string {
  if (currencyCode === "IDR") {
    return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
  }).format(amount / 100);
}

export function getDefaultOptionIds(item: MenuItem): string[] {
  const ids: string[] = [];
  for (const group of item.modifierGroups) {
    const defaults = group.options.filter((o) => o.isDefault && o.isAvailable);
    if (defaults.length > 0) {
      for (const opt of defaults) ids.push(opt.id);
    } else if (group.isRequired) {
      const firstAvailable = group.options.find((o) => o.isAvailable);
      if (firstAvailable) ids.push(firstAvailable.id);
    }
  }
  return ids;
}

export function buildCartKey(itemId: string, optionIds: string[]): string {
  return `${itemId}::${[...optionIds].sort().join(",")}`;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
