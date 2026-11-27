import MenuManager from "@/components/admin/MenuManager";
import StaffAuthGate from "@/components/admin/StaffAuthGate";

export default function AdminMenuPage() {
  return (
    <StaffAuthGate>
      <MenuManager />
    </StaffAuthGate>
  );
}
