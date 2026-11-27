import type { OrderDetail } from "./order.model";
import type {
  InquiryStatus,
  InquiryType,
  OrderType,
  PrepStation,
} from "@/utils/constants";

export interface CustomerInquiry {
  id: string;
  orderType: OrderType;
  tableId?: string | null;
  tableNumber: string | null;
  assignedWaiterStaffId?: string | null;
  assignedWaiterName?: string | null;
  type: InquiryType;
  status: InquiryStatus;
  customerName: string | null;
  message: string;
  staffReply: string | null;
  resolvedByName?: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface OrderInquirySummary {
  currencyCode: string;
  totalOrders: number;
  paidOrders: number;
  unpaidOrders: number;
  cancelledOrders: number;
  grossRevenue: number;
  grossRevenueFormatted: string;
  paidRevenue: number;
  paidRevenueFormatted: string;
  unpaidRevenue: number;
  unpaidRevenueFormatted: string;
}

export interface OrderInquiryResponse {
  summary: OrderInquirySummary;
  orders: OrderDetail[];
}

export interface AdminMenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminModifierGroup {
  id: string;
  name: string;
  selectionType: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  isActive: boolean;
}

export interface AdminMenuItem {
  id: string;
  categoryId: string;
  sku: string | null;
  name: string;
  description: string;
  basePrice: number;
  basePriceFormatted: string;
  imageUrl: string | null;
  prepStation: PrepStation;
  prepTimeMinutes: number;
  isAvailable: boolean;
  availableForDineIn: boolean;
  availableForTakeaway: boolean;
  sortOrder: number;
  modifierGroupIds: string[];
}

export interface AdminMenuResponse {
  currencyCode: string;
  categories: AdminMenuCategory[];
  modifierGroups: AdminModifierGroup[];
  items: AdminMenuItem[];
}
