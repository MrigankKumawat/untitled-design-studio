import { useContext } from "react";

import { PaymentPreviewContext } from "./payment-preview-store";

export function usePayments() {
  const context = useContext(PaymentPreviewContext);
  if (!context) throw new Error("usePayments must be used inside PaymentPreviewProvider.");
  return context;
}
