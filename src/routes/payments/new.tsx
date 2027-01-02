import { createFileRoute } from "@tanstack/react-router";

import { RecordPaymentPage } from "@/features/payments/pages/RecordPaymentPage";

export const Route = createFileRoute("/payments/new")({
  head: () => ({ meta: [{ title: "Record payment — PhysioFlow" }] }),
  component: RecordPaymentPage,
});
