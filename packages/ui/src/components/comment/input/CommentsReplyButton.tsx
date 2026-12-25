import { CommentReplyIcon } from "#@/components/comment/icons/comment-reply";
import { UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";

interface Props {
  /** Number of replies; hidden when zero. */
  count?: number;
  onClick: () => void;
}

const CommentsReplyButton = ({ count = 0, onClick }: Props) => {
  const { t } = useTranslation();

  return (
    <UnstyledButton
      onClick={onClick}
      aria-label={t("comment.actions.reply")}
      className={
        "text-muted hover:text-accent flex min-h-9 items-center gap-1.5 px-1.5"
      }
    >
      <CommentReplyIcon size={18} />
      {count > 0 && <span className={"text-[13px]"}>{count}</span>}
    </UnstyledButton>
  );
};

export { CommentsReplyButton };
