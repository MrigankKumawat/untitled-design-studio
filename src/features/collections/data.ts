import type { Patient } from "../patients/data";
import type { Payment } from "../payments/types";
import type { DailyCollectionSummary } from "./types";

export const CLINIC_TIME_ZONE = "Asia/Kolkata";

export function getClinicToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + days));
  return [
    shifted.getUTCFullYear(),
    String(shifted.getUTCMonth() + 1).padStart(2, "0"),
    String(shifted.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export function formatCollectionDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

export function getDailyCollectionSummary(
  payments: readonly Payment[],
  patients: readonly Patient[],
  date: string,
  clinicName: string,
): DailyCollectionSummary {
  const clinicPatientIds = new Set(
    patients.filter((patient) => patient.clinic === clinicName).map((patient) => patient.id),
  );
  const transactions = payments
    .filter((payment) => payment.payment_date === date && clinicPatientIds.has(payment.patient))
    .sort((left, right) => left.id - right.id);
  const cashCents = transactions
    .filter((payment) => payment.payment_method === "cash")
    .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);
  const onlineCents = transactions
    .filter((payment) => payment.payment_method === "online")
    .reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0);

  return {
    date,
    cash_collection: cashCents / 100,
    online_collection: onlineCents / 100,
    total_collection: (cashCents + onlineCents) / 100,
    transaction_count: transactions.length,
    transactions,
  };
}
