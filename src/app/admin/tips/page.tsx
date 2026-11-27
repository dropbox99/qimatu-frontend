import StaffAuthGate from "@/components/admin/StaffAuthGate";
import TipsDashboard from "@/components/admin/TipsDashboard";

export default function AdminTipsPage() {
  return (
    <StaffAuthGate>
      <TipsDashboard />
    </StaffAuthGate>
  );
}
