export interface WaiterTipSummary {
  waiterId: string;
  waiterName: string;
  waiterUsername: string;
  tipCount: number;
  totalAmount: number;
  totalFormatted: string;
  averageAmount: number;
  averageFormatted: string;
  averageRating?: number | null;
  ratingCount?: number;
}

export interface WaiterTipRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  tableNumber: string | null;
  waiterId: string;
  waiterName: string;
  waiterUsername: string;
  amount: number;
  amountFormatted: string;
  rating?: number | null;
  note: string | null;
  createdAt: string;
}

export interface TipAccumulationResponse {
  scope: "SELF" | "ALL";
  currencyCode: string;
  totalTipsCount: number;
  totalAmount: number;
  totalFormatted: string;
  averageAmount: number;
  averageFormatted: string;
  averageRating?: number | null;
  ratingCount?: number;
  waiters: WaiterTipSummary[];
  tips: WaiterTipRecord[];
}
