import { InitialItemStatistics } from "#@/components/statistics/hooks/useItemStatistics";
import { ItemLikesButton } from "#@/components/statistics/input/ItemLikesButton";
import {
  ActivityResponseDto,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import sourceType = StatisticsSourceRequestDto.sourceType;

export type ActivityLikesItem = Omit<ActivityResponseDto, "statistics"> & {
  statistics?: InitialItemStatistics | null;
};

interface Props {
  activity: ActivityLikesItem;
}

const ActivityItemLikes = ({ activity }: Props) => {
  return (
    <ItemLikesButton
      sourceId={activity.id}
      sourceType={sourceType.ACTIVITY}
      initialStatistics={activity.statistics ?? undefined}
    />
  );
};

export { ActivityItemLikes };
