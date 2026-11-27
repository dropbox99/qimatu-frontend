import StaffAuthGate from "@/components/admin/StaffAuthGate";
import StaffManager from "@/components/admin/StaffManager";

export default function AdminStaffPage() {
  return (
    <StaffAuthGate>
      <StaffManager />
    </StaffAuthGate>
  );
}
