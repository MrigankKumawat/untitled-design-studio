import type { ClinicRecord, PatientRecord } from "../../lib/api-client";

/** Presentation shape used by the existing patient, treatment, and payment screens. */
export type Patient = {
  id: string;
  name: string;
  mobile: string;
  address: string;
  clinic: string;
  clinicId: number;
  isActive: boolean;
};

export type NewPatient = {
  name: string;
  mobile: string;
  address: string;
  clinicId: number;
};

export type Clinic = Pick<ClinicRecord, "id" | "clinic_name" | "is_active">;

export function mapPatientRecord(record: PatientRecord, clinics: readonly ClinicRecord[]): Patient {
  const clinic = clinics.find((item) => item.id === record.clinic);
  return {
    id: String(record.id),
    name: record.patient_name,
    mobile: record.phone_number,
    address: record.address,
    clinic: clinic?.clinic_name ?? `Clinic ${record.clinic}`,
    clinicId: record.clinic,
    isActive: record.is_active,
  };
}

export function mapClinicRecord(record: ClinicRecord): Clinic {
  return { id: record.id, clinic_name: record.clinic_name, is_active: record.is_active };
}

export function normalizeMobile(mobile: string): string {
  return mobile.replace(/\D/g, "");
}
