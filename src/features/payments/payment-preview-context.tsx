import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { usePatientPreview } from "../patients/use-patient-preview";
import { initialPayments, nextPaymentId, validatePayment } from "./data";
import { PaymentPreviewContext } from "./payment-preview-store";
import type { NewPayment, Payment } from "./types";

export function PaymentPreviewProvider({ children }: { children: ReactNode }) {
  const { patients } = usePatientPreview();
  const [payments, setPayments] = useState(initialPayments);
  const paymentsRef = useRef(payments);

  const addPayment = useCallback(
    (input: NewPayment): Payment | null => {
      if (Object.keys(validatePayment(input, patients)).length > 0) return null;

      const created: Payment = {
        ...input,
        transaction_reference: input.transaction_reference.trim(),
        id: nextPaymentId(paymentsRef.current),
      };
      const next = [created, ...paymentsRef.current];
      paymentsRef.current = next;
      setPayments(next);
      return created;
    },
    [patients],
  );

  const value = useMemo(() => ({ payments, addPayment }), [payments, addPayment]);
  return <PaymentPreviewContext.Provider value={value}>{children}</PaymentPreviewContext.Provider>;
}
