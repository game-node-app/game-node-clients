import { ItemCommentsButton } from "#@/components/comment/input/ItemCommentsButton";
import { PostComments } from "#@/components/feed/cards/PostComments";
import { useItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import { Collapse, Group } from "@mantine/core";
import {
  FindAllCommentsDto,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { useState } from "react";

/**
 * Like and comment on an activity. The statistics are read without the feed's
 * seed because it has no comment count; reads are batched per page.
 */
export function ActivityDiaryActions({ activityId }: { activityId: string }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const statistics = useItemStatistics(
    activityId,
    StatisticsSourceRequestDto.sourceType.ACTIVITY,
  );

  return (
    <>
      <Group className={"-mb-1 gap-1"}>
        <ItemLikesButton
          sourceId={activityId}
          sourceType={StatisticsSourceRequestDto.sourceType.ACTIVITY}
          size={"lg"}
          icon={"heart"}
        />
        <ItemCommentsButton
          sourceId={activityId}
          sourceType={FindAllCommentsDto.sourceType.ACTIVITY}
          onClick={() => setCommentsOpen((previous) => !previous)}
          aria-expanded={commentsOpen}
          size={"lg"}
        />
      </Group>
      <Collapse expanded={commentsOpen} keepMounted={false}>
        <PostComments
          postId={activityId}
          sourceType={"activity"}
          commentsCount={statistics.data?.commentsCount ?? 0}
        />
      </Collapse>
    </>
  );
}
