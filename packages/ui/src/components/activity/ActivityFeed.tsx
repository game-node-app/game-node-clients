import {
  ActivityFeedTabValue,
  CenteredErrorMessage,
  InfiniteLoaderChildren,
  useInfiniteActivities,
} from "#@/components";
import { ActivityDiary } from "#@/components/activity/diary/ActivityDiary";
import { ACTIVITY_PAGE_SIZE } from "#@/components/activity/diary/ActivityRails";
import { Skeleton, Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useCallback, useMemo } from "react";

interface Props {
  criteria: ActivityFeedTabValue;
  children: InfiniteLoaderChildren;
}

const ActivityFeed = ({ criteria, children }: Props) => {
  const { t } = useTranslation();
  const activityQuery = useInfiniteActivities({
    criteria,
    limit: ACTIVITY_PAGE_SIZE,
  });

  const items = useMemo(() => {
    if (!activityQuery.data) return undefined;
    return activityQuery.data.pages?.flatMap((page) => page.data);
  }, [activityQuery.data]);

  const isLoading = activityQuery.isLoading;
  const isError = activityQuery.isError;

  const isEmpty =
    activityQuery.data != undefined &&
    activityQuery.data?.pages.some((page) => {
      return page.pagination.totalItems === 0;
    });

  const buildSkeletons = useCallback(() => {
    return new Array(4).fill(0).map((_, i) => {
      return <Skeleton key={i} className={"w-full h-[180px]"} />;
    });
  }, []);

  return (
    <Stack className={"w-full h-full gap-xs"}>
      {activityQuery.isLoading && buildSkeletons()}
      {!isLoading && isEmpty && (
        <CenteredErrorMessage message={t("activity.messages.noActivities")} />
      )}
      {isError && (
        <CenteredErrorMessage message={t("activity.messages.fetchError")} />
      )}

      {items && <ActivityDiary activities={items} />}

      {children({
        fetchNextPage: async () => {
          await activityQuery.fetchNextPage();
        },
        isFetching: activityQuery.isFetching,
        hasNextPage: activityQuery.hasNextPage,
      })}
    </Stack>
  );
};

export { ActivityFeed };
