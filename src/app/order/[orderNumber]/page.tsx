import OrderTracker from "@/components/order/OrderTracker";

export const dynamic = "force-dynamic";

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return <OrderTracker orderNumber={orderNumber} />;
}
