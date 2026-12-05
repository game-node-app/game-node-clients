import { createCommentEditorExtensions } from "#@/components/comment/editor/CommentEditor";
import { CommentsListItemActions } from "#@/components/comment/view/CommentsListItemActions";
import { CommentsThreadListView } from "#@/components/comment/view/CommentsThreadListView";
import { UserAvatarGroup } from "#@/components/general/avatar/UserAvatarGroup";
import { RelativeDate } from "#@/components/general/RelativeDate.tsx";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { Collapse, Flex, Group, Spoiler, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  CreateCommentDto,
  FindTranslationsRequestDto,
} from "@repo/wrapper/server";
import { EditorContent, useEditor } from "@tiptap/react";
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
  onEditStart: (commentId: string) => void;
}

const CommentsListItem = ({
  comment,
  sourceId,
  sourceType,
  onEditStart,
}: Props) => {
  const { t } = useTranslation();
  const [isReadMore, setIsReadMore] = useState(false);
  const translation = useContentTranslation({
    sourceType: COMMENT_TRANSLATION_SOURCE[sourceType],
    sourceId: comment?.id,
    content: comment?.content,
  });

  const nonEditableEditor = useEditor(
    {
      extensions: createCommentEditorExtensions(""),
      editable: false,
      content: translation.content,
      immediatelyRender: window != undefined,
    },
    [comment, translation.content],
  );

  const [commentThreadOpened, commentThreadUtils] = useDisclosure();

  if (!nonEditableEditor) return;

  return (
    <Stack className={"w-full h-full"}>
      <Group w={"100%"} justify={"space-evenly"} wrap={"wrap"}>
        <Group className={"w-full flex-nowrap justify-between"}>
          <Flex
            justify={{
              base: "space-between",
              lg: "start",
            }}
            align={{
              base: "center",
              lg: "start",
            }}
          >
            <UserAvatarGroup
              avatarProps={{
                size: "md",
              }}
              userId={comment.profileUserId}
              groupProps={{
                gap: "md",
              }}
            />
          </Flex>

          <RelativeDate c={"dimmed"} fz={"sm"} date={comment.createdAt} />
        </Group>

        <Stack className={"w-full gap-1.5"}>
          <Spoiler
            hideLabel={t("actions.showLess")}
            showLabel={t("actions.showMore")}
            expanded={isReadMore}
            onExpandedChange={setIsReadMore}
            maxHeight={250}
          >
            <ContentTranslationSwap translation={translation}>
              <EditorContent editor={nonEditableEditor} className={"w-full"} />
            </ContentTranslationSwap>
          </Spoiler>
          <ContentTranslationToggle translation={translation} />
        </Stack>
        <Stack className={"w-full"}>
          <CommentsListItemActions
            comment={comment}
            sourceId={sourceId}
            sourceType={sourceType}
            onEditStart={onEditStart}
            onCommentThreadClick={commentThreadUtils.toggle}
          />
        </Stack>
      </Group>
      <Collapse
        expanded={commentThreadOpened}
        className={"flex w-full justify-end"}
        transitionDuration={100}
      >
        <Stack className={"w-full h-full"}>
          <CommentsThreadListView
            comment={comment}
            sourceId={sourceId}
            sourceType={sourceType}
          />
        </Stack>
      </Collapse>
    </Stack>
  );
};

export { CommentsListItem };
