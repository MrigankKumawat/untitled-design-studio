export const paymentMethods = ["cash", "online"] as const;

export type PaymentMethod = (typeof paymentMethods)[number];

// `patient` uses the local preview patient key; Django exposes this as a Patient FK.
export type Payment = {
  id: number;
  patient: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  transaction_reference: string;
  notes: string;
};

export type NewPayment = Omit<Payment, "id">;

export type PaymentErrors = Partial<
  Record<"patient" | "amount" | "payment_date" | "payment_method" | "transaction_reference", string>
>;
