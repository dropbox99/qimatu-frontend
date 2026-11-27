import type { QrSession } from "./auth.model";

export interface ModifierOption {
  id: string;
  name: string;
  priceDelta: number;
  priceDeltaFormatted: string;
  isDefault: boolean;
  isAvailable: boolean;
}

export interface ModifierGroup {
  id: string;
  name: string;
  selectionType: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  minSelections: number;
  maxSelections: number | null;
  options: ModifierOption[];
}

export interface MenuItem {
  id: string;
  sku: string | null;
  name: string;
  description: string | null;
  basePrice: number;
  basePriceFormatted: string;
  imageUrl: string | null;
  prepStation: string;
  prepTimeMinutes: number;
  isAvailable: boolean;
  modifierGroups: ModifierGroup[];
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  items: MenuItem[];
}

export interface MenuResponse {
  session: QrSession;
  currencyCode: string;
  categories: MenuCategory[];
}

export interface CartEntry {
  key: string;
  item: MenuItem;
  selectedOptionIds: string[];
  selectedOptionLabels: string[];
  unitPrice: number;
  quantity: number;
}
