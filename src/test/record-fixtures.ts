import type { Patient } from "../features/patients/data";
import type { Payment } from "../features/payments/types";
import type { TreatmentSession } from "../features/treatments/types";

export const initialPatients: Patient[] = [
  {
    id: "PT-0248",
    name: "Asha Sharma",
    mobile: "98765 43210",
    address: "",
    clinic: "Test Clinic",
    clinicId: 1,
    isActive: true,
  },
  {
    id: "PT-0182",
    name: "Asha Patel",
    mobile: "98211 45670",
    address: "",
    clinic: "Test Clinic",
    clinicId: 1,
    isActive: true,
  },
  {
    id: "PT-0108",
    name: "Ashay Desai",
    mobile: "98820 34561",
    address: "",
    clinic: "Test Clinic",
    clinicId: 1,
    isActive: true,
  },
];

export const initialTreatmentSessions: TreatmentSession[] = [
  {
    id: 1,
    patient: "PT-0248",
    treatment_date: "2026-06-18",
    description: "IFT + exercise",
    status: "completed",
    session_charge: 500,
  },
  {
    id: 2,
    patient: "PT-0248",
    treatment_date: "2026-06-20",
    description: "Manual therapy",
    status: "scheduled",
    session_charge: 500,
  },
  {
    id: 3,
    patient: "PT-0182",
    treatment_date: "2026-06-19",
    description: "Exercise therapy",
    status: "completed",
    session_charge: 700,
  },
];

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
    transaction_reference: "TEST-ONLINE-101",
    notes: "Advance for next visit",
  },
  {
    id: 3,
    patient: "PT-0182",
    amount: 850,
    payment_date: "2026-06-19",
    payment_method: "online",
    transaction_reference: "TEST-ONLINE-202",
    notes: "Patient advance",
  },
];
