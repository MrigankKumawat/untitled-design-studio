export const paymentMethods = ["cash", "online"] as const;

export type PaymentMethod = (typeof paymentMethods)[number];

// The API patient FK is numeric; the UI keeps it as a string for matching Patient IDs.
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
