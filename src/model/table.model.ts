export interface Zone {
  id: string;
  name: string;
  description: string | null;
}

export interface ActiveTableOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalFormatted: string;
  tipAmount?: number;
  tipFormatted?: string | null;
  preferredPaymentMethod?: "QRIS" | "CASH" | null;
  billPrintedAt: string | null;
  billHandedAt?: string | null;
  assignedWaiterStaffId?: string | null;
  assignedWaiterName?: string | null;
}

export interface TableQr {
  id: string;
  zoneId: string | null;
  tableNumber: string;
  displayName: string | null;
  capacity: number;
  status: string;
  hasPowerOutlet?: boolean;
  cleaningEndsAt?: string | null;
  activeOrder?: ActiveTableOrder | null;
  qrUrl: string | null;
  qrSvg: string | null;
}

export interface ActiveTakeawayOrder {
  id: string;
  orderNumber: string;
  customerName: string | null;
  status: string;
  paymentStatus: string;
  totalFormatted: string;
  tipAmount?: number;
  tipFormatted?: string | null;
  preferredPaymentMethod?: "QRIS" | "CASH" | null;
  billPrintedAt: string | null;
  createdAt: string;
}

export interface TakeawayQr {
  qrUrl: string | null;
  qrSvg: string | null;
}

export interface QrRotationInfo {
  lastRotatedAt: string | null;
  nextRotationAt: string;
  rotationHour: number;
}

export interface WaiterOption {
  id: string;
  name: string;
  username: string;
}

export interface AdminTablesResponse {
  zones: Zone[];
  tables: TableQr[];
  activeTakeawayOrders: ActiveTakeawayOrder[];
  takeaway: TakeawayQr;
  waiters?: WaiterOption[];
  qrRotation?: QrRotationInfo;
}
