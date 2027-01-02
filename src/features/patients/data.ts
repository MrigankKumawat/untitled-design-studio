export type Patient = {
  id: string;
  name: string;
  mobile: string;
  address: string;
  clinic: string;
  balance: number | null;
};

export type NewPatient = Pick<Patient, "name" | "mobile" | "address">;

export const DEMO_CLINIC = "Andheri clinic";

export const initialPatients: Patient[] = [
  {
    id: "PT-0248",
    name: "Asha Sharma",
    mobile: "98765 43210",
    address: "",
    clinic: DEMO_CLINIC,
    balance: 1500,
  },
  {
    id: "PT-0182",
    name: "Asha Patel",
    mobile: "98211 45670",
    address: "",
    clinic: DEMO_CLINIC,
    balance: 0,
  },
  {
    id: "PT-0108",
    name: "Ashay Desai",
    mobile: "98820 34561",
    address: "",
    clinic: DEMO_CLINIC,
    balance: 500,
  },
];

export function normalizeMobile(mobile: string): string {
  return mobile.replace(/\D/g, "");
}

export function searchPatients(patients: readonly Patient[], query: string): Patient[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return [...patients];

  const digitsQuery = normalizeMobile(normalizedQuery);
  return patients.filter((patient) => {
    const matchesName = patient.name.toLocaleLowerCase().includes(normalizedQuery);
    const matchesMobile =
      digitsQuery.length > 0 && normalizeMobile(patient.mobile).includes(digitsQuery);
    return matchesName || matchesMobile;
  });
}

export function nextPatientId(patients: readonly Patient[]): string {
  const highestId = patients.reduce((highest, patient) => {
    const matchedNumber = patient.id.match(/^PT-(\d+)$/)?.[1];
    const value = Number(matchedNumber ?? 0);
    return Number.isFinite(value) ? Math.max(highest, value) : highest;
  }, 0);

  return `PT-${String(highestId + 1).padStart(4, "0")}`;
}
