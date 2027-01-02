import type { Patient } from "../patients/data";

export function formatAdminRupees(value: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value)}`;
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
      (digits.length > 0 && patient.mobile.replace(/\D/g, "").includes(digits));
    return matchesClinic && matchesQuery;
  });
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
