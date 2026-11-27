import FeedbackBoard from "@/components/admin/FeedbackBoard";
import StaffAuthGate from "@/components/admin/StaffAuthGate";

export default function AdminFeedbackPage() {
  return (
    <StaffAuthGate>
      <FeedbackBoard />
    </StaffAuthGate>
  );
}
