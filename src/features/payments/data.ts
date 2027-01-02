import type { Patient } from "../patients/data";
import type { TreatmentSession } from "../treatments/types";
import type { NewPayment, Payment, PaymentErrors } from "./types";
import { paymentMethods } from "./types";

export const initialPayments: Payment[] = [
  {
    id: 1,
    patient: "PT-0248",
    amount: 250,
    payment_date: "2026-06-18",
    payment_method: "cash",
    transaction_reference: "",
    notes: "",
  },
  {
    id: 2,
    patient: "PT-0248",
    amount: 100,
    payment_date: "2026-06-19",
    payment_method: "online",
    transaction_reference: "DEMO-ONLINE-101",
    notes: "Advance for next visit",
  },
  {
    id: 3,
    patient: "PT-0182",
    amount: 850,
    payment_date: "2026-06-19",
    payment_method: "online",
    transaction_reference: "DEMO-ONLINE-202",
    notes: "Patient advance",
  },
];

export function isValidPaymentDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function validatePayment(input: NewPayment, patients: readonly Patient[]): PaymentErrors {
  const errors: PaymentErrors = {};
  if (!input.patient || !patients.some((patient) => patient.id === input.patient)) {
    errors.patient = "Select an existing patient.";
  }
  if (
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    !/^\d{1,8}(?:\.\d{1,2})?$/.test(String(input.amount))
  ) {
    errors.amount = "Enter an amount greater than ₹0 with up to 2 decimal places.";
  }
  if (!isValidPaymentDate(input.payment_date)) {
    errors.payment_date = "Enter a valid payment date.";
  }
  if (!paymentMethods.includes(input.payment_method)) {
    errors.payment_method = "Select Cash or Online.";
  }
  if (input.transaction_reference.length > 150) {
    errors.transaction_reference = "Reference must be 150 characters or fewer.";
  }
  return errors;
}

export function getPatientPayments(
  payments: readonly Payment[],
  patientId: Patient["id"],
): Payment[] {
  return payments
    .filter((payment) => payment.patient === patientId)
    .sort(
      (left, right) => right.payment_date.localeCompare(left.payment_date) || right.id - left.id,
    );
}

export function calculatePatientTotalPaid(
  payments: readonly Payment[],
  patientId: Patient["id"],
): number {
  const totalCents = payments
    .filter((payment) => payment.patient === patientId)
    .reduce((total, payment) => total + Math.round(payment.amount * 100), 0);
  return totalCents / 100;
}

export function calculatePatientOutstandingBalance(
  sessions: readonly TreatmentSession[],
  payments: readonly Payment[],
  patientId: Patient["id"],
): number {
  const completedChargesCents = sessions
    .filter((session) => session.patient === patientId && session.status === "completed")
    .reduce((total, session) => total + Math.round(session.session_charge * 100), 0);
  const totalPaidCents = payments
    .filter((payment) => payment.patient === patientId)
    .reduce((total, payment) => total + Math.round(payment.amount * 100), 0);
  return (completedChargesCents - totalPaidCents) / 100;
}

export function nextPaymentId(payments: readonly Payment[]): number {
  return payments.reduce((highest, payment) => Math.max(highest, payment.id), 0) + 1;
}
