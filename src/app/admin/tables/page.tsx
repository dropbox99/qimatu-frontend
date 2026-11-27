import StaffAuthGate from "@/components/admin/StaffAuthGate";
import TablesManager from "@/components/admin/TablesManager";

export default function AdminTablesPage() {
  return (
    <StaffAuthGate>
      <TablesManager />
    </StaffAuthGate>
  );
}
