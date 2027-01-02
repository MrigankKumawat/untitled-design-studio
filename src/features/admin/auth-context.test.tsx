import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../../lib/api-client";
import { AdminAuthProvider, requireAdminSession, useAdminAuth } from "./auth-context";

const profile = {
  id: 7,
  username: "central-admin",
  email: "admin@example.test",
  is_staff: true,
  is_superuser: false,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function expectLoginRedirect(promise: Promise<unknown>) {
  return expect(promise).rejects.toMatchObject({
    options: { to: "/admin/login" },
  });
}

describe("admin route session guard", () => {
  beforeEach(() => {
    document.cookie = "csrftoken=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  });

  it("redirects unauthenticated admin route access to the login page", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ detail: "Forbidden" }, 403)));
    const queryClient = new QueryClient();

    await expectLoginRedirect(requireAdminSession(queryClient));
  });

  it("treats a 401 profile response as unauthenticated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ detail: "Unauthorized" }, 401)),
    );
    const queryClient = new QueryClient();

    await expectLoginRedirect(requireAdminSession(queryClient));
  });

  it("allows an admin route when Django returns a valid profile", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(profile)));
    const queryClient = new QueryClient();

    await expect(requireAdminSession(queryClient)).resolves.toEqual(profile);
  });

  it("clears access after logout and redirects a later dashboard attempt", async () => {
    document.cookie = "csrftoken=test-token; path=/";
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(profile))
      .mockResolvedValueOnce(jsonResponse({ message: "Admin logout successful" }))
      .mockResolvedValueOnce(jsonResponse({ detail: "Forbidden" }, 403));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient();

    await requireAdminSession(queryClient);
    await apiClient.logout();
    await expectLoginRedirect(requireAdminSession(queryClient));
    expect(fetchMock.mock.calls.map(([url, options]) => [url, options?.method ?? "GET"])).toEqual([
      ["/api/admin/profile/", "GET"],
      ["/api/admin/logout/", "POST"],
      ["/api/admin/profile/", "GET"],
    ]);
  });

  it("redirects when a previously valid session has expired", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(profile))
      .mockResolvedValueOnce(jsonResponse({ detail: "Forbidden" }, 403));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient();

    await requireAdminSession(queryClient);
    await expectLoginRedirect(requireAdminSession(queryClient));
  });

  it("shows a retryable error on network failure and resolves after retry", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(jsonResponse(profile));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function AuthStatus() {
      const auth = useAdminAuth();
      return (
        <div>
          {auth.isLoading
            ? "Loading"
            : auth.admin
              ? `Authenticated: ${auth.admin.username}`
              : "Unauthenticated"}
          {auth.sessionError && <p role="alert">{auth.sessionError}</p>}
          {auth.sessionError && (
            <button type="button" onClick={() => void auth.retrySession()}>
              Retry session check
            </button>
          )}
        </div>
      );
    }

    function renderWithAuth(children: ReactNode) {
      return render(
        <QueryClientProvider client={queryClient}>
          <AdminAuthProvider>{children}</AdminAuthProvider>
        </QueryClientProvider>,
      );
    }

    renderWithAuth(<AuthStatus />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the PhysioFlow API",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry session check" }));
    expect(await screen.findByText("Authenticated: central-admin")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
