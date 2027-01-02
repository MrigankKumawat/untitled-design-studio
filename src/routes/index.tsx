import { createFileRoute } from "@tanstack/react-router";

import { TodayPage } from "@/features/patients/pages/TodayPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — PhysioFlow" },
      {
        name: "description",
        content: "A daily workspace for clinic collections and patient care.",
      },
    ],
  }),
  component: TodayPage,
});
