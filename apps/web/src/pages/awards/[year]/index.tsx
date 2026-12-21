import React from "react";
import { useRouter } from "next/router";
import { useAwardEventRedirect } from "@repo/ui";
import { PageSkeleton } from "@repo/ui";

const AwardsEventPage = () => {
  const router = useRouter();
  const { year } = router.query;
  const eventYear = Array.isArray(year) ? undefined : Number(year);
  useAwardEventRedirect(eventYear);

  return <PageSkeleton />;
};

export default AwardsEventPage;
