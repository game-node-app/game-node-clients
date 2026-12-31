import React from "react";
import { Box, Stack } from "@mantine/core";
import {
  ActivityFeed,
  ActivityFeedLayout,
  InfiniteLoaderProps,
  PageHeading,
  TitleActivityIcon,
  SimpleInfiniteLoader,
} from "@repo/ui";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { OpenGraph } from "@/components/general/OpenGraph";

const All = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Stack className={"w-full items-center"}>
      <OpenGraph title={t("seo.feed.title")} />
      <Box className={"w-full"}>
        <PageHeading
          icon={TitleActivityIcon}
          title={t("navigation.activity")}
          className={"mb-4"}
        />
        <ActivityFeedLayout
          layout={"web"}
          currentTab={"all"}
          onChange={(tab) => {
            router.push(`/activity/${tab}`);
          }}
        >
          <ActivityFeed criteria={"all"}>
            {(props: InfiniteLoaderProps) => (
              <SimpleInfiniteLoader {...props} />
            )}
          </ActivityFeed>
        </ActivityFeedLayout>
      </Box>
    </Stack>
  );
};

export default All;
