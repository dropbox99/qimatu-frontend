import type { StaffRole } from "./constants";

export type AdminRoute =
  | "/admin/tables"
  | "/admin/kds"
  | "/admin/menu"
  | "/admin/feedback"
  | "/admin/inquiries"
  | "/admin/tips"
  | "/admin/staff";

export interface RolePermissions {
  allowedRoutes: AdminRoute[];
  defaultRoute: AdminRoute;
  isReadOnly: boolean;
  canAccessDatabase: boolean;
  canManageStaff: boolean;
  canManageTablesAndQr: boolean;
  canShowDineInQr: boolean;
  canShowTakeawayQr: boolean;
  canReserveTable: boolean;
  canPrintBill: boolean;
  canPayOrder: boolean;
  canAdvanceKitchen: boolean;
  canCompleteServedOrder: boolean;
  canEditMenu: boolean;
  canRespondInquiries: boolean;
}

export const ROLE_PERMISSIONS: Record<StaffRole, RolePermissions> = {
  ADMIN: {
    allowedRoutes: [
      "/admin/tables",
      "/admin/kds",
      "/admin/menu",
      "/admin/feedback",
      "/admin/inquiries",
      "/admin/tips",
      "/admin/staff",
    ],
    defaultRoute: "/admin/tables",
    isReadOnly: false,
    canAccessDatabase: true,
    canManageStaff: true,
    canManageTablesAndQr: true,
    canShowDineInQr: true,
    canShowTakeawayQr: true,
    canReserveTable: true,
    canPrintBill: true,
    canPayOrder: true,
    canAdvanceKitchen: true,
    canCompleteServedOrder: true,
    canEditMenu: true,
    canRespondInquiries: false,
  },
  MANAGER: {
    allowedRoutes: [
      "/admin/tables",
      "/admin/kds",
      "/admin/menu",
      "/admin/feedback",
      "/admin/inquiries",
      "/admin/tips",
    ],
    defaultRoute: "/admin/tables",
    isReadOnly: true,
    canAccessDatabase: false,
    canManageStaff: false,
    canManageTablesAndQr: false,
    canShowDineInQr: false,
    canShowTakeawayQr: false,
    canReserveTable: false,
    canPrintBill: false,
    canPayOrder: false,
    canAdvanceKitchen: false,
    canCompleteServedOrder: false,
    canEditMenu: false,
    canRespondInquiries: false,
  },
  BARISTA: {
    allowedRoutes: ["/admin/kds"],
    defaultRoute: "/admin/kds",
    isReadOnly: false,
    canAccessDatabase: false,
    canManageStaff: false,
    canManageTablesAndQr: false,
    canShowDineInQr: false,
    canShowTakeawayQr: false,
    canReserveTable: false,
    canPrintBill: false,
    canPayOrder: false,
    canAdvanceKitchen: true,
    canCompleteServedOrder: false,
    canEditMenu: false,
    canRespondInquiries: false,
  },
  KITCHEN: {
    allowedRoutes: ["/admin/kds"],
    defaultRoute: "/admin/kds",
    isReadOnly: false,
    canAccessDatabase: false,
    canManageStaff: false,
    canManageTablesAndQr: false,
    canShowDineInQr: false,
    canShowTakeawayQr: false,
    canReserveTable: false,
    canPrintBill: false,
    canPayOrder: false,
    canAdvanceKitchen: true,
    canCompleteServedOrder: false,
    canEditMenu: false,
    canRespondInquiries: false,
  },
  CASHIER: {
    allowedRoutes: ["/admin/tables"],
    defaultRoute: "/admin/tables",
    isReadOnly: false,
    canAccessDatabase: false,
    canManageStaff: false,
    canManageTablesAndQr: false,
    canShowDineInQr: false,
    canShowTakeawayQr: true,
    canReserveTable: false,
    canPrintBill: true,
    canPayOrder: true,
    canAdvanceKitchen: false,
    canCompleteServedOrder: false,
    canEditMenu: false,
    canRespondInquiries: false,
  },
  SERVER: {
    allowedRoutes: ["/admin/tables", "/admin/tips"],
    defaultRoute: "/admin/tables",
    isReadOnly: false,
    canAccessDatabase: false,
    canManageStaff: false,
    canManageTablesAndQr: false,
    canShowDineInQr: true,
    canShowTakeawayQr: false,
    canReserveTable: true,
    canPrintBill: false,
    canPayOrder: false,
    canAdvanceKitchen: false,
    canCompleteServedOrder: true,
    canEditMenu: false,
    canRespondInquiries: true,
  },
};

const DEFAULT_CUSTOM_PERMISSIONS: RolePermissions = {
  allowedRoutes: ["/admin/tables"],
  defaultRoute: "/admin/tables",
  isReadOnly: false,
  canAccessDatabase: false,
  canManageStaff: false,
  canManageTablesAndQr: false,
  canShowDineInQr: false,
  canShowTakeawayQr: false,
  canReserveTable: false,
  canPrintBill: false,
  canPayOrder: false,
  canAdvanceKitchen: false,
  canCompleteServedOrder: false,
  canEditMenu: false,
  canRespondInquiries: false,
};

export function getRolePermissions(
  role: string,
  customPermissions?: Partial<RolePermissions> | null
): RolePermissions {
  const builtin = ROLE_PERMISSIONS[role as StaffRole];
  if (builtin) {
    return customPermissions ? { ...builtin, ...customPermissions } : builtin;
  }
  return {
    ...DEFAULT_CUSTOM_PERMISSIONS,
    ...(customPermissions ?? {}),
  };
}

export function canAccessRoute(
  role: string,
  pathname: string,
  customPermissions?: Partial<RolePermissions> | null
): boolean {
  const perms = getRolePermissions(role, customPermissions);
  return perms.allowedRoutes.includes(pathname as AdminRoute);
}
