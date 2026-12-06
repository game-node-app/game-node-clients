import React from "react";
import { useRouter } from "next/router";
import { Box } from "@mantine/core";
import { ImporterScreen, SessionAuth } from "@repo/ui";

function TypePage() {
  const router = useRouter();
  const { type } = router.query;

  return (
    <SessionAuth>
      <Box className={"w-full"}>
        {typeof type === "string" ? <ImporterScreen source={type} /> : null}
      </Box>
    </SessionAuth>
  );
}

export default TypePage;
