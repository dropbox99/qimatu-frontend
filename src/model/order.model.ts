import type { OrderStatus, OrderType, PaymentStatus } from "@/utils/constants";

export interface OrderQuote {
  currencyCode: string;
  subtotalAmount: number;
  subtotalFormatted: string;
  serviceChargeAmount: number;
  serviceChargeFormatted: string;
  taxAmount: number;
  taxFormatted: string;
  totalAmount: number;
  totalFormatted: string;
}

export interface OrderModifierSummary {
  groupName: string;
  optionName: string;
  priceDelta: number;
}

export interface OrderItemSummary {
  id: string;
  name: string;
  prepStation: string;
  quantity: number;
  lineTotal: number;
  lineTotalFormatted: string;
  specialInstructions: string | null;
  isPrepared?: boolean;
  modifiers: OrderModifierSummary[];
}

export interface OrderTipSummary {
  id: string;
  amount: number;
  amountFormatted: string;
  rating?: number | null;
  note: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  tableNumber: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  customerName: string | null;
  customerNote: string | null;
  currencyCode: string;
  subtotalAmount: number;
  subtotalFormatted: string;
  serviceChargeAmount: number;
  serviceChargeFormatted: string;
  taxAmount: number;
  taxFormatted: string;
  discountAmount: number;
  discountFormatted: string;
  totalAmount: number;
  totalFormatted: string;
  billPrintedAt: string | null;
  readyAt: string | null;
  servedAt?: string | null;
  completedAt: string | null;
  preferredPaymentMethod?: "QRIS" | "CASH" | null;
  createdAt: string;
  servedByName?: string | null;
  tip?: OrderTipSummary | null;
  items: OrderItemSummary[];
}

export interface ReceiptPayload {
  cafeName: string;
  address: string | null;
  phone: string | null;
  footerText: string | null;
  currencyCode: string;
  jobType: "KITCHEN_TICKET" | "BARISTA_TICKET" | "CUSTOMER_BILL" | "PAYMENT_RECEIPT";
  orderNumber: string;
  orderType: OrderType;
  tableNumber: string | null;
  customerName: string | null;
  createdAt: string;
  items: Array<{
    name: string;
    quantity: number;
    unitBasePrice: number;
    modifiersTotal: number;
    lineTotal: number;
    specialInstructions: string | null;
    modifiers: Array<{
      groupName: string;
      optionName: string;
      priceDelta: number;
    }>;
  }>;
  subtotalAmount: number;
  serviceChargeAmount: number;
  serviceChargeLabel: string;
  taxAmount: number;
  taxLabel: string;
  discountAmount: number;
  tipAmount?: number;
  tipWaiterName?: string | null;
  totalAmount: number;
  payQrUrl?: string | null;
  payQrSvg?: string | null;
  payment?: {
    receiptNumber: string;
    method: string;
    amountTendered: number;
    changeAmount: number;
    paidAt: string;
  };
}

export interface PrintJobRecord {
  id: string;
  orderId: string;
  jobType: ReceiptPayload["jobType"];
  status: "QUEUED" | "PRINTING" | "PRINTED" | "FAILED";
  payloadJson: ReceiptPayload;
  errorMessage: string | null;
  printedAt: string | null;
}
