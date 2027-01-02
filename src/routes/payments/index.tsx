import { createFileRoute } from "@tanstack/react-router";

import { PaymentListPage } from "@/features/payments/pages/PaymentListPage";

export const Route = createFileRoute("/payments/")({
  head: () => ({ meta: [{ title: "Payments — PhysioFlow" }] }),
  component: PaymentListPage,
});
