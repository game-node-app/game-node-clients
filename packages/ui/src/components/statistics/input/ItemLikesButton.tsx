import { useUserId } from "#@/components/auth/hooks/useUserId";
import {
  IToggleLikeProps,
  useUserLike,
} from "#@/components/statistics/hooks/useUserLike";
import { ActionIcon, ActionIconProps, Text } from "@mantine/core";
import {
  IconHeart,
  IconHeartFilled,
  IconThumbUp,
  IconThumbUpFilled,
} from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useTranslation } from "@repo/locales";

interface Props extends IToggleLikeProps, ActionIconProps {
  /**
   * Social feeds use the heart.
   * @default "thumb"
   */
  icon?: "thumb" | "heart";
}

const ItemLikesButton = ({
  sourceType,
  sourceId,
  initialStatistics,
  icon = "thumb",
  ...others
}: Props) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const [likesCount, isLiked, toggleUserLike] = useUserLike({
    sourceId: sourceId,
    sourceType: sourceType,
    initialStatistics,
  });

  const Icon = icon === "heart" ? IconHeart : IconThumbUp;
  const FilledIcon = icon === "heart" ? IconHeartFilled : IconThumbUpFilled;

  return (
    <ActionIcon
      onClick={async () => {
        if (!userId) {
          void redirectToAuth();
          return;
        }
        toggleUserLike();
      }}
      variant={"subtle"}
      size={"xl"}
      color={isLiked ? "brand" : "var(--gn-text)"}
      aria-label={t("actions.like")}
      aria-pressed={isLiked}
      data-disabled={!userId}
      {...others}
    >
      {isLiked ? <FilledIcon /> : <Icon />}
      {likesCount > 0 && <Text>{likesCount}</Text>}
    </ActionIcon>
  );
};

export { ItemLikesButton };
