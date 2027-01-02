import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { ApiError, apiClient, type AdminProfile } from "../../lib/api-client";

type AdminAuthValue = {
  admin: AdminProfile | null;
  isLoading: boolean;
  sessionError: string | null;
  isLoggingIn: boolean;
  isLoggingOut: boolean;
  isCheckingSession: boolean;
  retrySession: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthValue | null>(null);
const adminProfileKey = ["admin", "profile"] as const;

async function restoreAdminSession(): Promise<AdminProfile | null> {
  try {
    return await apiClient.getAdminProfile();
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

export async function requireAdminSession(queryClient: QueryClient): Promise<AdminProfile> {
  const admin = await queryClient.fetchQuery({
    queryKey: adminProfileKey,
    queryFn: restoreAdminSession,
    retry: false,
    // Revalidate on route entry so an expired Django session cannot rely on a
    // previously cached profile.
    staleTime: 0,
  });
  if (!admin) throw redirect({ to: "/admin/login" });
  return admin;
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: adminProfileKey,
    queryFn: restoreAdminSession,
    enabled: typeof window !== "undefined",
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      await apiClient.login(username, password);
      return apiClient.getAdminProfile();
    },
    onSuccess: (admin) => queryClient.setQueryData(adminProfileKey, admin),
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiClient.logout(),
    onSuccess: () => queryClient.setQueryData(adminProfileKey, null),
  });

  const value: AdminAuthValue = {
    admin: profileQuery.data ?? null,
    // On the server the query is intentionally disabled, but protected route
    // content must remain hidden until the browser verifies the session.
    isLoading: typeof window === "undefined" || profileQuery.isLoading,
    isCheckingSession: profileQuery.isFetching,
    sessionError:
      profileQuery.isError && profileQuery.error instanceof Error
        ? profileQuery.error.message
        : null,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    retrySession: async () => {
      await profileQuery.refetch();
    },
    login: async (username, password) => {
      await loginMutation.mutateAsync({ username, password });
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
  };

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const value = useContext(AdminAuthContext);
  if (!value) throw new Error("useAdminAuth must be used inside AdminAuthProvider.");
  return value;
}

export function useOptionalAdminAuth(): AdminAuthValue | null {
  return useContext(AdminAuthContext);
}
