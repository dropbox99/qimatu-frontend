import { redirect } from "next/navigation";
import { getServerSession } from "@/services/server.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { session } = await getServerSession();
  if (session?.activeOrderNumber) {
    redirect(`/order/${encodeURIComponent(session.activeOrderNumber)}`);
  }
  if (session) {
    redirect("/menu");
  }
  redirect("/scan-required");
}
