export const ORDER_TYPES = ["DINE_IN", "TAKEAWAY"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const TABLE_STATUSES = [
  "AVAILABLE",
  "OCCUPIED",
  "RESERVED",
  "CLEANING",
] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "SERVED",
  "COMPLETED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_TRACKER_STEPS = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "SERVED",
  "COMPLETED",
] as const;

export const NEXT_ORDER_STATUS: Record<OrderStatus, OrderStatus | null> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
  SERVED: "COMPLETED",
  COMPLETED: null,
  CANCELLED: null,
};

export const PAYMENT_STATUSES = [
  "UNPAID",
  "PARTIALLY_PAID",
  "PAID",
  "VOID",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const STAFF_ROLES = [
  "ADMIN",
  "MANAGER",
  "CASHIER",
  "BARISTA",
  "KITCHEN",
  "SERVER",
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager (View Only)",
  CASHIER: "Cashier",
  BARISTA: "Barista",
  KITCHEN: "Kitchen",
  SERVER: "Staff / Waiter",
};

export const PREP_STATIONS = ["BARISTA", "KITCHEN", "PASTRY"] as const;
export type PrepStation = (typeof PREP_STATIONS)[number];

export const INQUIRY_TYPES = [
  "CALL_STAFF",
  "REQUEST_BILL",
  "QUESTION",
  "COMPLAINT",
  "OTHER",
] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

export const INQUIRY_TYPE_LABELS: Record<InquiryType, string> = {
  CALL_STAFF: "Call Staff",
  REQUEST_BILL: "Request Bill",
  QUESTION: "Question",
  COMPLAINT: "Issue / Feedback",
  OTHER: "Other",
};

export const INQUIRY_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const QR_COOKIE_NAME = "qimatu_qr_sid";

export const API_ENDPOINTS = {
  qrActivate: "/api/qr/activate",
  session: "/api/session",
  menu: "/api/menu",
  orderQuote: "/api/orders/quote",
  orders: "/api/orders",
  inquiries: "/api/inquiries",
  orderByNumber: (orderNumber: string) => `/api/orders/${encodeURIComponent(orderNumber)}`,
  orderConfirmReceived: (orderNumber: string) =>
    `/api/orders/${encodeURIComponent(orderNumber)}/confirm-received`,
  orderTip: (orderNumber: string) => `/api/orders/${encodeURIComponent(orderNumber)}/tip`,
  orderMidtransSnap: (orderNumber: string) =>
    `/api/orders/${encodeURIComponent(orderNumber)}/midtrans/snap`,
  orderEvents: (orderNumber: string) => `/api/events/orders/${encodeURIComponent(orderNumber)}`,
  adminAuthMe: "/api/admin/auth/me",
  adminAuthLogin: "/api/admin/auth/login",
  adminAuthLogout: "/api/admin/auth/logout",
  adminEvents: "/api/admin/events",
  adminOrders: "/api/admin/orders",
  adminOrderStatus: (id: string) => `/api/admin/orders/${id}/status`,
  adminOrderBillHanded: (id: string) => `/api/admin/orders/${id}/bill-handed`,
  adminOrderItemPrepared: (id: string) => `/api/admin/order-items/${id}/prepared`,
  adminOrderPay: (id: string) => `/api/admin/orders/${id}/pay`,
  adminOrderMidtransQris: (id: string) => `/api/admin/orders/${id}/midtrans/qris`,
  adminOrderPrintBill: (id: string) => `/api/admin/orders/${id}/print-bill`,
  adminZones: "/api/admin/zones",
  adminZoneById: (id: string) => `/api/admin/zones/${id}`,
  adminTables: "/api/admin/tables",
  adminTableStatus: (id: string) => `/api/admin/tables/${id}/status`,
  adminQrRotate: "/api/admin/qr-codes/rotate",
  adminQrRotateAll: "/api/admin/qr-codes/rotate-all",
  adminMenu: "/api/admin/menu",
  adminMenuCategories: "/api/admin/menu/categories",
  adminMenuCategoryById: (id: string) => `/api/admin/menu/categories/${id}`,
  adminMenuItems: "/api/admin/menu/items",
  adminMenuItemById: (id: string) => `/api/admin/menu/items/${id}`,
  adminInquiries: "/api/admin/inquiries",
  adminTips: "/api/admin/tips",
  adminInquiryById: (id: string) => `/api/admin/inquiries/${id}`,
  adminOrderInquiries: "/api/admin/inquiries/orders",
  adminRoles: "/api/admin/roles",
  adminRoleById: (id: string) => `/api/admin/roles/${id}`,
  adminStaff: "/api/admin/staff",
  adminStaffById: (id: string) => `/api/admin/staff/${id}`,
} as const;
