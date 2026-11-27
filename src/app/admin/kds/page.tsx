import KdsBoard from "@/components/admin/KdsBoard";
import StaffAuthGate from "@/components/admin/StaffAuthGate";

export default function AdminKdsPage() {
  return (
    <StaffAuthGate>
      <KdsBoard />
    </StaffAuthGate>
  );
}
