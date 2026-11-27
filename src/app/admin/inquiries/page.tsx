import SalesInquiryBoard from "@/components/admin/SalesInquiryBoard";
import StaffAuthGate from "@/components/admin/StaffAuthGate";

export default function AdminInquiriesPage() {
  return (
    <StaffAuthGate>
      <SalesInquiryBoard />
    </StaffAuthGate>
  );
}
