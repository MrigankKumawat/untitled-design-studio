import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { initialPatients } from "./record-fixtures";

const clinicRecord = {
  id: 1,
  clinic_name: "Test Clinic",
  address: "",
  contact_number: "",
  assigned_staff: "",
  is_active: true,
  created_at: "",
  updated_at: "",
};

export const patientRecordsForTests = initialPatients.map((patient) => ({
  id: patient.id,
  patient_name: patient.name,
  phone_number: patient.mobile,
  clinic: patient.clinicId,
  address: patient.address,
  created_at: "",
  updated_at: "",
  is_active: patient.isActive,
}));

export function createPatientQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(["patients", "list"], patientRecordsForTests);
  queryClient.setQueryData(["clinics", "list"], [clinicRecord]);
  for (const patient of patientRecordsForTests) {
    queryClient.setQueryData(["patients", "detail", String(patient.id)], patient);
  }
  return queryClient;
}

export function withPatientQueryClient(
  children: ReactNode,
  queryClient = createPatientQueryClient(),
) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
