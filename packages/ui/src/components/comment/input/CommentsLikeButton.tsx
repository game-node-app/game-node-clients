import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CommentLikeIcon } from "#@/components/comment/icons/comment-like";
import { CommentLikeFilledIcon } from "#@/components/comment/icons/comment-like-filled";
import {
  IToggleLikeProps,
  useUserLike,
} from "#@/components/statistics/hooks/useUserLike";
import { cn } from "#@/util";
import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";

const CommentsLikeButton = ({ sourceId, sourceType }: IToggleLikeProps) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();
  const [likesCount, isLiked, toggleUserLike] = useUserLike({
    sourceId,
    sourceType,
  });
  const Icon = isLiked ? CommentLikeFilledIcon : CommentLikeIcon;

  return (
    <UnstyledButton
      onClick={() => {
        if (!userId) {
          void redirectToAuth();
          return;
        }
        toggleUserLike();
      }}
      aria-label={t("actions.like")}
      aria-pressed={isLiked}
      className={cn(
        "hover:text-accent flex min-h-9 items-center gap-1.5 px-1.5",
        isLiked ? "text-brand" : "text-muted",
      )}
    >
      <Icon size={18} />
      {likesCount > 0 && <span className={"text-[13px]"}>{likesCount}</span>}
    </UnstyledButton>
  );
};

export { CommentsLikeButton };
