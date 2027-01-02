import { DEMO_CLINIC, type Patient } from "../patients/data";
import type { Payment } from "../payments/types";
import type { TreatmentSession } from "../treatments/types";
import type { AdminClinic, ClinicPerformance, OutstandingPatient } from "./types";

// The application is scoped to six clinics. Local sample data currently includes
// details for Andheri only; do not synthesize records for the other five.
export const CLINIC_NETWORK_SIZE = 6;
export const adminPreviewClinics: AdminClinic[] = [
  {
    id: 1,
    clinic_name: DEMO_CLINIC,
    address: "",
    contact_number: "",
    assigned_staff: "",
    is_active: true,
  },
];

export function sumAmounts(amounts: readonly number[]): number {
  return amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100;
}

export function formatAdminRupees(value: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value)}`;
}

export function getClinicPerformance(
  clinics: readonly AdminClinic[],
  patients: readonly Patient[],
  sessions: readonly TreatmentSession[],
  payments: readonly Payment[],
): ClinicPerformance[] {
  return clinics.map((clinic) => {
    const clinicPatients = patients.filter((patient) => patient.clinic === clinic.clinic_name);
    const patientIds = new Set(clinicPatients.map((patient) => patient.id));
    return {
      clinic_id: clinic.id,
      clinic_name: clinic.clinic_name,
      total_patients: clinicPatients.length,
      total_sessions: sessions.filter(
        (session) => patientIds.has(session.patient) && session.status === "completed",
      ).length,
      total_collection: sumAmounts(
        payments
          .filter((payment) => patientIds.has(payment.patient))
          .map((payment) => payment.amount),
      ),
    };
  });
}

export function getOutstandingPatients(
  clinics: readonly AdminClinic[],
  patients: readonly Patient[],
  sessions: readonly TreatmentSession[],
  payments: readonly Payment[],
): OutstandingPatient[] {
  return patients.flatMap((patient) => {
    const completedCharges = sumAmounts(
      sessions
        .filter((session) => session.patient === patient.id && session.status === "completed")
        .map((session) => session.session_charge),
    );
    const totalPaid = sumAmounts(
      payments.filter((payment) => payment.patient === patient.id).map((payment) => payment.amount),
    );
    const outstandingBalance = Math.round((completedCharges - totalPaid) * 100) / 100;
    if (outstandingBalance <= 0) return [];
    return [
      {
        patient,
        clinic: clinics.find((clinic) => clinic.clinic_name === patient.clinic),
        outstanding_balance: outstandingBalance,
      },
    ];
  });
}

export function getDashboardSummary(
  clinicCount: number,
  patients: readonly Patient[],
  sessions: readonly TreatmentSession[],
  payments: readonly Payment[],
) {
  const totalPayable = sumAmounts(
    sessions
      .filter((session) => session.status === "completed")
      .map((session) => session.session_charge),
  );
  const totalCollections = sumAmounts(payments.map((payment) => payment.amount));
  return {
    total_clinics: clinicCount,
    total_patients: patients.length,
    total_collections: totalCollections,
    total_outstanding: Math.round((totalPayable - totalCollections) * 100) / 100,
  };
}

export function getClinicById(
  clinics: readonly AdminClinic[],
  id: string,
): AdminClinic | undefined {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) return undefined;
  return clinics.find((clinic) => clinic.id === numericId);
}

export function getClinicPatients(patients: readonly Patient[], clinicName: string): Patient[] {
  return patients.filter((patient) => patient.clinic === clinicName);
}

export function searchAdminPatients(
  patients: readonly Patient[],
  query: string,
  clinicName: string,
): Patient[] {
  const term = query.trim().toLocaleLowerCase();
  return patients.filter((patient) => {
    const matchesClinic = !clinicName || patient.clinic === clinicName;
    const digits = term.replace(/\D/g, "");
    const matchesQuery =
      !term ||
      patient.name.toLocaleLowerCase().includes(term) ||
      (digits.length > 0 && patient.mobile.replace(/\D/g, "").includes(digits)) ||
      patient.id.toLocaleLowerCase().includes(term);
    return matchesClinic && matchesQuery;
  });
}

export function getCompletedTreatmentMetrics(
  sessions: readonly TreatmentSession[],
  startDate: string,
  endDate: string,
) {
  const included = sessions.filter(
    (session) =>
      session.status === "completed" &&
      session.treatment_date >= startDate &&
      session.treatment_date <= endDate,
  );
  return {
    total_sessions: included.length,
    total_patients_treated: new Set(included.map((s) => s.patient)).size,
  };
}

export function getPaymentReport(payments: readonly Payment[], startDate: string, endDate: string) {
  const included = payments.filter(
    (payment) => payment.payment_date >= startDate && payment.payment_date <= endDate,
  );
  const cash = sumAmounts(included.filter((p) => p.payment_method === "cash").map((p) => p.amount));
  const online = sumAmounts(
    included.filter((p) => p.payment_method === "online").map((p) => p.amount),
  );
  return {
    total_transactions: included.length,
    cash_collection: cash,
    online_collection: online,
    total_collection: Math.round((cash + online) * 100) / 100,
  };
}

export function getCollectionTrend(
  payments: readonly Payment[],
  startDate: string,
  endDate: string,
) {
  const dateTotals = new Map<string, { cash: number; online: number }>();
  for (const payment of payments) {
    if (payment.payment_date < startDate || payment.payment_date > endDate) continue;
    const totals = dateTotals.get(payment.payment_date) ?? { cash: 0, online: 0 };
    const key = payment.payment_method === "cash" ? "cash" : "online";
    totals[key] = Math.round((totals[key] + payment.amount) * 100) / 100;
    dateTotals.set(payment.payment_date, totals);
  }
  const result: {
    date: string;
    cash_collection: number;
    online_collection: number;
    total_collection: number;
  }[] = [];
  const [year, month, day] = startDate.split("-").map(Number);
  const cursor = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  while (cursor.toISOString().slice(0, 10) <= endDate) {
    const date = cursor.toISOString().slice(0, 10);
    const totals = dateTotals.get(date) ?? { cash: 0, online: 0 };
    result.push({
      date,
      cash_collection: totals.cash,
      online_collection: totals.online,
      total_collection: Math.round((totals.cash + totals.online) * 100) / 100,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}

export function getClinicToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function getReportRange(period: "day" | "week" | "month", endDate: string) {
  const [year, month, day] = endDate.split("-").map(Number);
  const end = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  if (period === "day") return { start: endDate, end: endDate };
  if (period === "month") return { start: `${endDate.slice(0, 7)}-01`, end: endDate };
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 6);
  return {
    start: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}-${String(start.getUTCDate()).padStart(2, "0")}`,
    end: endDate,
  };
}
