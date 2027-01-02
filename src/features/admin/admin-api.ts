import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, type ClinicUpdate, type NewClinicRecord } from "../../lib/api-client";

export const adminDashboardKeys = {
  summary: ["admin", "dashboard", "summary"] as const,
  performance: ["admin", "dashboard", "clinic-performance"] as const,
  outstanding: ["admin", "dashboard", "outstanding-payments"] as const,
  clinics: ["admin", "clinics"] as const,
  clinic: (clinicId: string) => ["admin", "clinics", clinicId] as const,
};

export function useAdminDashboardSummary() {
  return useQuery({
    queryKey: adminDashboardKeys.summary,
    queryFn: () => apiClient.getDashboardSummary(),
  });
}

export function useAdminClinicPerformance() {
  return useQuery({
    queryKey: adminDashboardKeys.performance,
    queryFn: () => apiClient.getDashboardClinicPerformance(),
  });
}

export function useAdminOutstandingPayments() {
  return useQuery({
    queryKey: adminDashboardKeys.outstanding,
    queryFn: () => apiClient.getOutstandingPayments(),
  });
}

export function useAdminClinics() {
  return useQuery({ queryKey: adminDashboardKeys.clinics, queryFn: () => apiClient.getClinics() });
}

export function useAdminClinic(clinicId: string) {
  return useQuery({
    queryKey: adminDashboardKeys.clinic(clinicId),
    queryFn: () => apiClient.getClinic(clinicId),
    enabled: Boolean(clinicId),
  });
}

function useInvalidateClinicData() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.clinics }),
      queryClient.invalidateQueries({ queryKey: ["clinics"] }),
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.summary }),
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.performance }),
    ]);
}

export function useCreateClinic() {
  const invalidate = useInvalidateClinicData();
  return useMutation({
    mutationFn: (clinic: NewClinicRecord) => apiClient.createClinic(clinic),
    onSuccess: invalidate,
  });
}

export function useUpdateClinic(clinicId: string) {
  const invalidate = useInvalidateClinicData();
  return useMutation({
    mutationFn: (update: ClinicUpdate) => apiClient.updateClinic(clinicId, update),
    onSuccess: invalidate,
  });
}
