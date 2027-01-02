import { createFileRoute } from "@tanstack/react-router";

import { TodayPage } from "@/features/patients/pages/TodayPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — PhysioFlow" },
      {
        name: "description",
        content: "The Andheri clinic's daily workspace for collections and patients.",
      },
    ],
  }),
  component: TodayPage,
});
