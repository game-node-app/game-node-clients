import { CommentEditorView } from "#@/components/comment/editor/CommentEditorView";
import { CommentPost } from "#@/components/comment/view/CommentPost";
import { CommentsListItemActions } from "#@/components/comment/view/CommentsListItemActions";
import { CommentsListItemMenu } from "#@/components/comment/view/CommentsListItemMenu";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { Spoiler } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  CreateCommentDto,
  FindTranslationsRequestDto,
} from "@repo/wrapper/server";
import { useState } from "react";
import type { CommentSource, UserComment } from "../types";

const COMMENT_TRANSLATION_SOURCE: Record<
  CreateCommentDto.sourceType,
  FindTranslationsRequestDto.sourceType
> = {
  [CreateCommentDto.sourceType.REVIEW]:
    FindTranslationsRequestDto.sourceType.REVIEW_COMMENT,
  [CreateCommentDto.sourceType.ACTIVITY]:
    FindTranslationsRequestDto.sourceType.ACTIVITY_COMMENT,
  [CreateCommentDto.sourceType.POST]:
    FindTranslationsRequestDto.sourceType.POST_COMMENT,
};

interface Props extends CommentSource {
  comment: UserComment;
  onReply: () => void;
  connected?: boolean;
  dataSlot?: string;
}

const CommentsListItem = ({
  comment,
  sourceId,
  sourceType,
  onReply,
  connected,
  dataSlot,
}: Props) => {
  const { t } = useTranslation();
  const [isReadMore, setIsReadMore] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const translation = useContentTranslation({
    sourceType: COMMENT_TRANSLATION_SOURCE[sourceType],
    sourceId: comment?.id,
    content: comment?.content,
    authorId: comment?.profileUserId,
  });

  return (
    <CommentPost
      userId={comment.profileUserId}
      createdAt={comment.createdAt}
      connected={connected}
      dataSlot={dataSlot}
      menu={
        <CommentsListItemMenu
          comment={comment}
          sourceId={sourceId}
          sourceType={sourceType}
          onEditStart={() => setIsEditing(true)}
        />
      }
    >
      {isEditing ? (
        <CommentEditorView
          sourceId={sourceId}
          sourceType={sourceType}
          commentId={comment.id}
          onEditEnd={() => setIsEditing(false)}
        />
      ) : (
        <>
          <Spoiler
            hideLabel={t("actions.showLess")}
            showLabel={t("actions.showMore")}
            expanded={isReadMore}
            onExpandedChange={setIsReadMore}
            maxHeight={250}
          >
            <ContentTranslationSwap translation={translation}>
              <RichTextContent
                content={translation.content}
                className={"w-full text-sm"}
              />
            </ContentTranslationSwap>
          </Spoiler>
          <ContentTranslationToggle translation={translation} />
          <CommentsListItemActions
            comment={comment}
            sourceType={sourceType}
            onReply={onReply}
          />
        </>
      )}
    </CommentPost>
  );
};

export { CommentsListItem };
