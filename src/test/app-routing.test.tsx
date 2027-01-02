import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches patient list, add, and profile URLs", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/patients/").at(-1)?.routeId).toBe("/patients/");
    expect(router.matchRoutes("/patients/new").at(-1)?.routeId).toBe("/patients/new");
    expect(router.matchRoutes("/patients/PT-0248").at(-1)?.routeId).toBe("/patients/$patientId");
  });

  it("matches the treatment session list and add URLs", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/treatments/").at(-1)?.routeId).toBe("/treatments/");
    expect(router.matchRoutes("/treatments/new").at(-1)?.routeId).toBe("/treatments/new");
  });

  it("matches the payment list and record URLs", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/payments/").at(-1)?.routeId).toBe("/payments/");
    expect(router.matchRoutes("/payments/new").at(-1)?.routeId).toBe("/payments/new");
  });

  it("matches the daily collection URL", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/collections").at(-1)?.routeId).toBe("/collections");
  });

  it("matches every central admin workspace route without replacing clinic routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/login").at(-1)?.routeId).toBe("/admin/login");
    expect(router.matchRoutes("/admin/").at(-1)?.routeId).toBe("/admin/");
    expect(router.matchRoutes("/admin/clinics/").at(-1)?.routeId).toBe("/admin/clinics/");
    expect(router.matchRoutes("/admin/clinics/1").at(-1)?.routeId).toBe("/admin/clinics/$clinicId");
    expect(router.matchRoutes("/admin/patients").at(-1)?.routeId).toBe("/admin/patients");
    expect(router.matchRoutes("/admin/outstanding").at(-1)?.routeId).toBe("/admin/outstanding");
    expect(router.matchRoutes("/admin/reports").at(-1)?.routeId).toBe("/admin/reports");
    expect(router.matchRoutes("/collections").at(-1)?.routeId).toBe("/collections");
  });
});
