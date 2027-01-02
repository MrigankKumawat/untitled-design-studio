import type { Patient } from "../patients/data";
import type { Payment } from "../payments/types";
import type { TreatmentSession } from "../treatments/types";

export type AdminClinic = {
  id: number;
  clinic_name: string;
  address: string;
  contact_number: string;
  assigned_staff: string;
  is_active: boolean;
};

export type ClinicPerformance = {
  clinic_id: number;
  clinic_name: string;
  total_patients: number;
  total_sessions: number;
  total_collection: number;
};

export type OutstandingPatient = {
  patient: Patient;
  clinic: AdminClinic | undefined;
  outstanding_balance: number;
};

export type AdminPreviewData = {
  clinics: AdminClinic[];
  patients: Patient[];
  sessions: TreatmentSession[];
  payments: Payment[];
};
