"use client";

import { usePathname } from "next/navigation";
import { AdminRouteContentSkeleton } from "@/components/ui/Skeleton";

export default function AdminLoading() {
  const pathname = usePathname();
  return <AdminRouteContentSkeleton pathname={pathname} />;
}
