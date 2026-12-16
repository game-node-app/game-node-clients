import { useRouter } from "#@/util";
import { zodResolver } from "@hookform/resolvers/zod";
import { ActionIcon, Button, Flex, Group, Text, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  Break,
  DetailsBox,
  GameInfoReviewEditor,
  GameRating,
  ReviewListItem,
  useOwnCollectionEntryForGameId,
  useReviewForUserIdAndGameId,
  useUserId,
} from "@repo/ui";
import { ReviewsService } from "@repo/wrapper/server";
import { IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { GameReviewCard } from "#@/components/game/info/review/GameReviewCard";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GuildReviewLengthHint } from "#@/components/guild/view/GuildReviewLengthHint";
import { getReviewPlainTextLength } from "#@/components/guild/util/getReviewPlainTextLength";

const ReviewFormSchema = z.object({
  rating: z.number().min(0).max(5),
  content: z.string().optional().or(z.literal("")).or(z.literal("<p></p>")),
});

export type TReviewFormValues = z.infer<typeof ReviewFormSchema>;

interface IGameInfoReviewEditorViewProps {
  gameId: number;
  /**
   * `panel` renders the game page "Sua avaliação" panel (title, outlined action
   * button, helper text and the compact review card); `default` keeps the
   * DetailsBox used by the library and collection entry pages.
   * @default "default"
   */
  variant?: "default" | "panel";
  /** Called after the review is saved (e.g. to close a modal). */
  onSaved?: () => void;
  /** Alias kept for the review feed's focus panel modal. */
  onReviewSaved?: () => void;
  /**
   * Opens an existing review directly in edit mode (used by explicit Edit
   * actions). Creating a review already opens in edit mode by default.
   */
  editMode?: boolean;
}

const GameInfoReviewEditorView = ({
  gameId,
  variant = "default",
  onSaved,
  onReviewSaved,
  editMode = false,
}: IGameInfoReviewEditorViewProps) => {
  const { t } = useTranslation();
  const editReviewId = useRouter().query.get("editReviewId");
  const isPanel = variant === "panel";
  const [isEditMode, setIsEditMode] = useState<boolean>(editMode || !isPanel);
  const hasSetEditMode = useRef<boolean>(editMode);
  const [editorContentLength, setEditorContentLength] = useState<number>();

  const { watch, handleSubmit, formState, setValue } =
    useForm<TReviewFormValues>({
      mode: "onSubmit",
      resolver: zodResolver(ReviewFormSchema),
      defaultValues: {
        rating: 5,
      },
    });
  const queryClient = useQueryClient();

  const userId = useUserId();
  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);
  const collectionEntryQuery = useOwnCollectionEntryForGameId(gameId);

  const reviewMutation = useMutation({
    mutationFn: async (data: TReviewFormValues) => {
      await ReviewsService.reviewsControllerCreateOrUpdateV1({
        ...data,
        gameId: gameId,
      });
    },
    onSuccess: () => {
      reviewQuery.invalidate();
      onSaved?.();
      onReviewSaved?.();
      notifications.show({
        title: t("notifications.titles.success"),
        message:
          reviewQuery.data != undefined
            ? t("review.messages.updated")
            : t("review.messages.created"),
        color: "green",
      });
    },
    onError: () => {
      notifications.show({
        title: t("notifications.titles.failed"),
        message: t("review.messages.saveFailed"),
        color: "red",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["review"] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "all", userId] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "game-feed"] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "profile-feed"] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "feed"] });
      queryClient.invalidateQueries({ queryKey: ["review", "score"] });
    },
  });

  const rating = watch("rating");
  const content = watch("content");
  const reviewLength =
    editorContentLength ??
    getReviewPlainTextLength(content ?? reviewQuery.data?.content);
  const error = formState.errors.content || formState.errors.rating;

  const ownReviewId = reviewQuery.data?.id;
  useEffect(() => {
    if (editMode || !ownReviewId) return;
    if (!hasSetEditMode.current || ownReviewId === editReviewId) {
      setIsEditMode(ownReviewId === editReviewId);
      hasSetEditMode.current = true;
    }
  }, [editMode, editReviewId, ownReviewId]);

  useEffect(() => {
    if (reviewQuery.data && !formState.dirtyFields.rating) {
      setValue("rating", reviewQuery.data.rating);
    }
  }, [formState.dirtyFields.rating, reviewQuery.data, setValue]);

  const onSubmit = (data: TReviewFormValues) => {
    reviewMutation.mutate(data);
    reviewQuery.invalidate();
    setIsEditMode(false);
  };

  if (collectionEntryQuery.data == undefined) {
    return null;
  }

  const renderEditor = () => {
    return (
      <form className={"w-full h-full"} onSubmit={handleSubmit(onSubmit)}>
        <GameInfoReviewEditor
          gameId={gameId}
          onBlur={(html) => {
            setValue("content", html);
          }}
          onUpdate={(html) =>
            setEditorContentLength(getReviewPlainTextLength(html))
          }
        />
        <GuildReviewLengthHint length={reviewLength} />
        <Break />
        <Group mt={"md"} justify={"space-between"}>
          <Text
            fz={"sm"}
            ml={{ base: 0, lg: "0.5rem" }}
            className={"text-status-danger-text"}
          >
            {error?.message}
          </Text>
          <Group>
            <GameRating
              value={rating}
              onChange={(v) => setValue("rating", v)}
              readOnly={false}
              size={"lg"}
            />
            {!isPanel && reviewQuery.data != undefined && (
              <Tooltip label={t("actions.cancel")}>
                <ActionIcon
                  size={"lg"}
                  variant={"default"}
                  c={"red"}
                  aria-label={t("actions.cancel")}
                  onClick={() => setIsEditMode(false)}
                >
                  <IconX />
                </ActionIcon>
              </Tooltip>
            )}
            <Button type={"submit"} loading={reviewMutation.isPending}>
              {t("actions.submit")}
            </Button>
          </Group>
        </Group>
      </form>
    );
  };

  if (isPanel) {
    const panelActionLabel = isEditMode
      ? t("actions.cancel")
      : reviewQuery.data != undefined
        ? t("actions.edit")
        : t("library.entryPage.review.write");

    return (
      <GamePanel
        title={t("review.titles.yourReview")}
        className={"lg:gap-3"}
        action={
          <>
            {/* Figma desktop: outlined brand button, 36 tall (120 for
                "Editar"), radius 8. */}
            <Button
              variant={"outline"}
              color={"brand"}
              radius={"md"}
              className={
                "hidden h-9 min-w-[7.5rem] px-4 text-[15px] font-semibold lg:inline-flex"
              }
              onClick={() => setIsEditMode((previous) => !previous)}
            >
              {panelActionLabel}
            </Button>
            {/* Mobile: plain brand label on the panel title row, so the row
                keeps the design height (the padded hit area is visual only). */}
            <button
              type="button"
              className="-my-2 shrink-0 rounded-sm py-2 text-[13px] font-medium text-brand transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:outline-none lg:hidden"
              onClick={() => setIsEditMode((previous) => !previous)}
            >
              {panelActionLabel}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          {/* The helper line only exists in the desktop frame. */}
          <p className="hidden text-[13px] leading-5 text-dimmed-1 lg:block">
            {t("review.descriptions.writePublic")}
          </p>
          {isEditMode
            ? renderEditor()
            : reviewQuery.data != undefined && (
                <GameReviewCard
                  review={reviewQuery.data}
                  onEditStart={() => setIsEditMode(true)}
                />
              )}
        </div>
      </GamePanel>
    );
  }

  const renderInnerContent = () => {
    if (!isEditMode && reviewQuery.data != undefined) {
      return (
        <ReviewListItem
          review={reviewQuery.data}
          onEditStart={() => setIsEditMode(true)}
        />
      );
    }

    return renderEditor();
  };

  return (
    <DetailsBox
      title={t("review.titles.yourReview")}
      description={
        isEditMode ? t("review.descriptions.writePublic") : undefined
      }
    >
      <Flex wrap={"wrap"} w={"100%"} h={"100%"} justify={"start"}>
        {renderInnerContent()}
      </Flex>
    </DetailsBox>
  );
};

export { GameInfoReviewEditorView };
