import { redirect } from "next/navigation";
import MenuClient from "@/components/menu/MenuClient";
import { getServerMenu } from "@/services/server.service";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const menuData = await getServerMenu();
  if (!menuData) {
    redirect("/scan-required");
  }

  return (
    <MenuClient
      session={menuData.session}
      currencyCode={menuData.currencyCode}
      categories={menuData.categories}
    />
  );
}
