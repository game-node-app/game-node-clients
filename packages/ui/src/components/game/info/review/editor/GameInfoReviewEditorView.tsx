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
}

const GameInfoReviewEditorView = ({
  gameId,
  variant = "default",
}: IGameInfoReviewEditorViewProps) => {
  const { t } = useTranslation();
  const editReviewId = useRouter().query.get("editReviewId");
  const isPanel = variant === "panel";
  const [isEditMode, setIsEditMode] = useState<boolean>(!isPanel);
  const hasSetEditMode = useRef<boolean>(false);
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
    if (
      ownReviewId &&
      (!hasSetEditMode.current || ownReviewId === editReviewId)
    ) {
      setIsEditMode(ownReviewId === editReviewId);
      hasSetEditMode.current = true;
    }
  }, [editReviewId, ownReviewId]);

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
        action={
          <>
            {/* Desktop: outlined tertiary button. Mobile: plain brand label. */}
            <Button
              variant={"outline"}
              color={"brand"}
              size={"sm"}
              radius={"md"}
              className={"hidden lg:inline-block"}
              onClick={() => setIsEditMode((previous) => !previous)}
            >
              {panelActionLabel}
            </Button>
            <Button
              variant={"transparent"}
              color={"brand"}
              size={"compact-md"}
              px={0}
              className={"text-[13px] font-medium lg:hidden"}
              onClick={() => setIsEditMode((previous) => !previous)}
            >
              {panelActionLabel}
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-dimmed-1">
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
