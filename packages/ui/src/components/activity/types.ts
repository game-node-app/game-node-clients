import type { ActivityResponseDto } from "@repo/wrapper/server";

export type ActivityItemData = ActivityResponseDto;

export interface ActivityItemProps {
  activity: ActivityItemData;
  withUserAvatar?: boolean;
  variant?: "card" | "default";
}
