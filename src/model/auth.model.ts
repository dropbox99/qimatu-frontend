import type { OrderType, StaffRole } from "@/utils/constants";

export interface QrSession {
  sessionId: string;
  qrCodeId: string;
  orderType: OrderType;
  tableId: string | null;
  tableNumber: string | null;
  tableDisplayName: string | null;
  customerName: string | null;
  activeOrderNumber?: string | null;
  expiresAt: string;
}

export interface CafeInfo {
  name: string;
  currencyCode: string;
  taxRateBps: number;
  serviceChargeBps: number;
}

import type { RolePermissions } from "@/utils/permissions";

export interface RoleRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: RolePermissions;
  isSystem: boolean;
}

export interface StaffUser {
  id: string;
  name: string;
  username: string;
  role: string;
  roleId?: string | null;
  roleName?: string | null;
  permissions?: RolePermissions;
}

export interface StaffAccount extends StaffUser {
  roleId: string | null;
  roleName?: string | null;
  roleDescription?: string | null;
  password: string | null;
  isActive: boolean;
  createdAt: string;
}
