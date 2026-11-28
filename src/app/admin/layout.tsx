import StaffAuthGate from "@/components/admin/StaffAuthGate";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StaffAuthGate>{children}</StaffAuthGate>;
}
