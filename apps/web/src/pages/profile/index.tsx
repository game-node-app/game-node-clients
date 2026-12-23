import React, { useEffect } from "react";
import { useRouter, useUserId } from "@repo/ui";
import { PageSkeleton } from "@repo/ui";

const Index = () => {
  const router = useRouter();

  const userId = useUserId();

  useEffect(() => {
    if (userId) {
      router.push(`/profile/${userId}?${router.query.toString()}`, {
        shallow: true,
        replace: true,
      });
    }
  }, [router, userId]);

  return <PageSkeleton />;
};

export default Index;
