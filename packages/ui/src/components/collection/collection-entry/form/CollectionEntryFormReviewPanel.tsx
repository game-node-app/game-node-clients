import {
  CenteredLoading,
  DEFAULT_REVIEW_EDITOR_EXTENSIONS,
  GameRating,
  IGameAddFormProps,
  TGameAddOrUpdateValues,
  useReviewForUserIdAndGameId,
  useUserId,
} from "#@/components";
import { GuildReviewLengthHint } from "#@/components/guild/view/GuildReviewLengthHint";
import { getReviewPlainTextLength } from "#@/components/guild/util/getReviewPlainTextLength";
import { Input, Stack } from "@mantine/core";
import { RichTextEditor } from "@mantine/tiptap";
import { useTranslation } from "@repo/locales";
import { useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

const CollectionEntryFormReviewPanel = ({
  gameId,
}: Pick<IGameAddFormProps, "gameId">) => {
  const { t } = useTranslation();
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<TGameAddOrUpdateValues>();

  const userId = useUserId();

  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);

  const rating = watch("review.rating");
  const reviewContent = watch("review.content");
  const [editorContentLength, setEditorContentLength] = useState<number>();
  const reviewLength =
    editorContentLength ??
    getReviewPlainTextLength(reviewContent ?? reviewQuery.data?.content);

  const quickReviewEditor = useEditor(
    {
      extensions: DEFAULT_REVIEW_EDITOR_EXTENSIONS,
      content: reviewQuery.data?.content,
      immediatelyRender: false,
      onBlur: ({ editor }) => {
        const html = editor.getHTML();
        setValue("review.content", html, {
          shouldTouch: true,
        });
      },
      onUpdate: ({ editor }) => {
        setEditorContentLength(getReviewPlainTextLength(editor.getHTML()));
      },
    },
    [reviewQuery.data?.content],
  );

  useEffect(() => {
    if (reviewQuery.data) {
      /**
       * Set the watched fields individually: writing the parent `review` object
       * does not notify the `review.rating` / `review.content` watchers, so the
       * panel would stay empty until it was re-rendered by switching tabs.
       */
      setValue("review.rating", reviewQuery.data.rating, {
        shouldTouch: true,
      });
      setValue("review.content", reviewQuery.data.content, {
        shouldTouch: true,
      });
    }
  }, [reviewQuery.data, setValue]);

  if (reviewQuery.isLoading) {
    return <CenteredLoading />;
  }

  return (
    <Stack>
      <Input.Wrapper
        label={t("collectionEntry.review.quickLabel")}
        description={t("collectionEntry.review.quickDescription")}
        error={errors.review?.message}
      >
        <GameRating
          readOnly={false}
          className={"mt-2"}
          value={rating ?? undefined}
          size={"lg"}
          onChange={(v) =>
            setValue("review.rating", v, {
              shouldTouch: true,
            })
          }
        />
      </Input.Wrapper>
      {rating != undefined && (
        <>
          <Input.Wrapper
            description={t("collectionEntry.review.optionalDescription")}
          >
            <RichTextEditor editor={quickReviewEditor}>
              <RichTextEditor.Content mih={"20vh"} />
            </RichTextEditor>
          </Input.Wrapper>
          <GuildReviewLengthHint length={reviewLength} />
        </>
      )}
    </Stack>
  );
};

export { CollectionEntryFormReviewPanel };
