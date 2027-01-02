import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient, type PatientUpdate } from "../../lib/api-client";
import { mapClinicRecord, mapPatientRecord, type NewPatient } from "./data";

const patientsKey = ["patients"] as const;
const patientListKey = [...patientsKey, "list"] as const;
const clinicListKey = ["clinics", "list"] as const;
const patientSearchKey = (query: string) => ["patients", "search", query] as const;
const patientDetailKey = (patientId: string) => ["patients", "detail", patientId] as const;

export const patientQueryKeys = {
  all: patientsKey,
  list: patientListKey,
  search: patientSearchKey,
  detail: patientDetailKey,
};

export function usePatients(searchTerm = "") {
  const queryClient = useQueryClient();
  const normalizedSearch = searchTerm.trim();
  const clinicsQuery = useQuery({
    queryKey: clinicListKey,
    queryFn: apiClient.getClinics,
    enabled: typeof window !== "undefined",
    retry: false,
  });
  const patientsQuery = useQuery({
    queryKey: normalizedSearch ? patientSearchKey(normalizedSearch) : patientListKey,
    queryFn: () =>
      normalizedSearch ? apiClient.searchPatients(normalizedSearch) : apiClient.getPatients(),
    enabled: typeof window !== "undefined",
    retry: false,
  });
  const createMutation = useMutation({
    mutationFn: (input: NewPatient) =>
      apiClient.createPatient({
        patient_name: input.name,
        phone_number: input.mobile,
        clinic: input.clinicId,
        address: input.address,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientsKey });
    },
  });

  const clinicRecords = clinicsQuery.data ?? [];
  return {
    patients: (patientsQuery.data ?? []).map((record) => mapPatientRecord(record, clinicRecords)),
    clinics: clinicRecords.map(mapClinicRecord),
    clinicsLoading: clinicsQuery.isLoading,
    clinicError: clinicsQuery.error ?? null,
    isLoading: patientsQuery.isLoading || clinicsQuery.isLoading,
    error: patientsQuery.error ?? clinicsQuery.error ?? null,
    isCreating: createMutation.isPending,
    addPatient: async (input: NewPatient) =>
      mapPatientRecord(await createMutation.mutateAsync(input), clinicRecords),
    retry: async () => {
      await Promise.all([patientsQuery.refetch(), clinicsQuery.refetch()]);
    },
  };
}

export function useUpdatePatient(patientId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (update: PatientUpdate) => apiClient.updatePatient(patientId, update),
    onSuccess: async (updatedPatient) => {
      queryClient.setQueryData(patientDetailKey(patientId), updatedPatient);
      await queryClient.invalidateQueries({ queryKey: patientsKey });
    },
  });
}

export function usePatientRecord(patientId: string) {
  const clinicsQuery = useQuery({
    queryKey: clinicListKey,
    queryFn: apiClient.getClinics,
    enabled: typeof window !== "undefined",
    retry: false,
  });
  const patientQuery = useQuery({
    queryKey: patientDetailKey(patientId),
    queryFn: () => apiClient.getPatient(patientId),
    enabled: typeof window !== "undefined" && Boolean(patientId),
    retry: false,
  });

  return {
    patient: patientQuery.data
      ? mapPatientRecord(patientQuery.data, clinicsQuery.data ?? [])
      : null,
    isLoading: patientQuery.isLoading || clinicsQuery.isLoading,
    error: patientQuery.error ?? clinicsQuery.error ?? null,
    retry: async () => {
      await Promise.all([patientQuery.refetch(), clinicsQuery.refetch()]);
    },
  };
}
