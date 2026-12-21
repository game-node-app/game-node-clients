import React, { useEffect } from "react";
import { Container } from "@mantine/core";
import { useRouter } from "next/router";
import { PageSkeleton } from "@repo/ui";

const Index = () => {
  const router = useRouter();
  useEffect(() => {
    router.push("/activity/all");
  }, [router]);
  return (
    <Container fluid p={0}>
      <PageSkeleton />
    </Container>
  );
};

export default Index;
