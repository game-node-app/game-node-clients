import React, { useEffect } from "react";
import { useRouter } from "next/router";
import { SessionAuth, useUserId } from "@repo/ui";
import { PageSkeleton } from "@repo/ui";

const RedirectToOwnLibrary = () => {
  const userId = useUserId();
  const router = useRouter();
  useEffect(() => {
    if (userId) {
      router.push("/library/" + userId);
    }
  }, [router, userId]);
  return <PageSkeleton />;
};

const Index = () => (
  <SessionAuth>
    <RedirectToOwnLibrary />
  </SessionAuth>
);

export default Index;
