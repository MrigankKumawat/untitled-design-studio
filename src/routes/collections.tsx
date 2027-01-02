import { createFileRoute } from "@tanstack/react-router";

import { DailyCollectionPage } from "@/features/collections/pages/DailyCollectionPage";

export const Route = createFileRoute("/collections")({
  head: () => ({ meta: [{ title: "Daily collection — PhysioFlow" }] }),
  component: DailyCollectionPage,
});
