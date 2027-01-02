import { createContext } from "react";

import type { NewPayment, Payment } from "./types";

export type PaymentPreviewContextValue = {
  payments: Payment[];
  addPayment: (input: NewPayment) => Payment | null;
};

export const PaymentPreviewContext = createContext<PaymentPreviewContextValue | null>(null);
