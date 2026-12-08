import {
  ContentTranslationSwap,
  ItemCommentsButton,
  ItemDropdown,
  ItemLikesButton,
  PostImageLightboxContext,
  UserAvatarGroup,
  useOnMobile,
} from "#@/components";
import { usePostsListItemActions } from "#@/components/posts/hooks/usePostsListItemActions";
import { cn } from "#@/util";
import { Group, Spoiler } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  FindAllCommentsDto,
  Post,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { IconMessages } from "@tabler/icons-react";
import dayjs from "dayjs";
import { EditorContent } from "@tiptap/react";
import classes from "./GameDiscussion.module.css";

interface Props {
  item: Post;
  selected?: boolean;
  /**
   * Selected-post comments live in the desktop side panel. When provided the
   * comment button selects the post instead of opening the comments modal.
   */
  onSelectPost?: (postId: string) => void;
}

/**
 * Community post card of the discussion tab: author row with the actions menu,
 * the post body (rich text and images) and a footer with the date and the
 * comment/like buttons.
 */
const GameDiscussionPostCard = ({ item, selected, onSelectPost }: Props) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const {
    editor,
    translation,
    isOwnPost,
    dialogs,
    openComments,
    openReport,
    openRemove,
  } = usePostsListItemActions(item);

  if (!editor) return null;

  const handleCommentClick = () => {
    if (!onMobile && onSelectPost) {
      onSelectPost(item.id);
      return;
    }
    openComments();
  };

  return (
    <article
      className={classes.postCard}
      data-selected={selected ? "true" : "false"}
      data-testid="discussion-post-card"
      data-post-id={item.id}
    >
      {dialogs}
      <header className="flex w-full items-center justify-between gap-2 px-2 py-1">
        <UserAvatarGroup
          userId={item.profileUserId}
          avatarProps={{ size: 24 }}
          groupProps={{ gap: 8, wrap: "nowrap" }}
          textProps={{
            fz: 14,
            fw: 500,
            c: "var(--gn-text-chalk)",
            lh: "normal",
          }}
        />
        <div>
          <ItemDropdown size={20} iconSize={16}>
            <ItemDropdown.ReportButton
              onClick={openReport}
              disabled={isOwnPost}
            />
            {isOwnPost && <ItemDropdown.RemoveButton onClick={openRemove} />}
          </ItemDropdown>
        </div>
      </header>
      <div className={cn("w-full px-2", classes.cardBody, classes.postContent)}>
        <Spoiler
          hideLabel={t("actions.showLess")}
          showLabel={t("actions.showMore")}
          maxHeight={300}
        >
          <PostImageLightboxContext>
            <ContentTranslationSwap translation={translation}>
              <EditorContent editor={editor} />
            </ContentTranslationSwap>
          </PostImageLightboxContext>
        </Spoiler>
      </div>
      <footer
        className={cn(
          "flex h-10 w-full items-center justify-between border-0 border-t border-solid border-line px-2 py-[10px]",
          classes.cardFooter,
        )}
      >
        <Group gap={12} wrap="nowrap">
          <span className="text-[10px] leading-normal text-chalk">
            {dayjs(item.createdAt).format("DD/MM/YYYY")}
          </span>
          <span className="text-[10px] leading-normal text-chalk">
            {dayjs(item.createdAt).format("HH:mm")}
          </span>
        </Group>
        <Group gap={32} wrap="nowrap">
          <ItemCommentsButton
            onClick={handleCommentClick}
            sourceId={item.id}
            sourceType={FindAllCommentsDto.sourceType.POST}
            size={"md"}
            icon={<IconMessages size={18} stroke={1.5} />}
            data-testid="discussion-post-comments"
          />
          <ItemLikesButton
            sourceId={item.id}
            sourceType={StatisticsSourceRequestDto.sourceType.POST}
            size={"md"}
          />
        </Group>
      </footer>
    </article>
  );
};

export { GameDiscussionPostCard };
