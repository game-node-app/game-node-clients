import { cn, useRouter } from "#@/util";
import { zodResolver } from "@hookform/resolvers/zod";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { ReviewsService } from "@repo/wrapper/server";
import { IconX } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { GameRating } from "#@/components/general/input/GameRating";
import { useGame } from "#@/components/game/hooks/useGame";
import { GuildReviewLengthHint } from "#@/components/guild/view/GuildReviewLengthHint";
import { getReviewPlainTextLength } from "#@/components/guild/util/getReviewPlainTextLength";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { GamePanel } from "../../layout/GamePanel";
import { GameReviewCard } from "../GameReviewCard";
import {
  GameInfoReviewEditor,
  type ReviewEditorCaptureApi,
} from "./GameInfoReviewEditor";
import { useReviewEditorLayout } from "./captures/useReviewEditorLayout";
import styles from "./ReviewEditorView.module.css";

export {
  createDefaultReviewEditorExtensions,
  DEFAULT_REVIEW_EDITOR_EXTENSIONS,
} from "./GameInfoReviewEditor";

const ReviewFormSchema = z.object({
  rating: z.number().min(0).max(5),
  content: z.string().optional().or(z.literal("")).or(z.literal("<p></p>")),
});

export type TReviewFormValues = z.infer<typeof ReviewFormSchema>;

interface IGameInfoReviewEditorViewProps {
  gameId: number;
  /**
   * `panel` renders the game page "Sua avaliação" panel (title, outlined action
   * button, helper text and the compact review card); `default` renders the
   * modal editor chrome (header, cover, game, rating, editor, warning, footer).
   * @default "default"
   */
  variant?: "default" | "panel";
  /** Called after the review is saved (e.g. to close a modal). */
  onSaved?: () => void;
  /** Alias kept for the review feed's focus panel modal. */
  onReviewSaved?: () => void;
  /** Called by the editor's close button or cancel action. */
  onCancel?: () => void;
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
  onCancel,
  editMode = false,
}: IGameInfoReviewEditorViewProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const editReviewId = router.query.get("editReviewId");
  const layout = useReviewEditorLayout();
  const isMobile = layout === "mobile";
  const isPanel = variant === "panel";
  const [isEditMode, setIsEditMode] = useState<boolean>(editMode || !isPanel);
  const hasSetEditMode = useRef<boolean>(editMode);
  const [editorContentLength, setEditorContentLength] = useState<number>();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const isPublishingRef = useRef(false);
  const editorRef = useRef<Editor | null>(null);
  const captureApiRef = useRef<ReviewEditorCaptureApi | null>(null);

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
  const gameQuery = useGame(gameId, { relations: { cover: true } });
  const gameName = gameQuery.data?.name ?? "";
  const coverUrl = gameQuery.data?.cover?.url ?? undefined;

  const reviewMutation = useMutation({
    mutationFn: async ({
      data,
      onCommitted,
    }: {
      data: TReviewFormValues & { gameId: number; content: string };
      onCommitted?: () => void;
    }) => {
      await ReviewsService.reviewsControllerCreateOrUpdateV1(data);
      onCommitted?.();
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
      // Saving promotes linked captures to public and changes their usages.
      queryClient.invalidateQueries({ queryKey: ["captures"] });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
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
    if (!isPanel || editMode || !ownReviewId) return;
    if (!hasSetEditMode.current || ownReviewId === editReviewId) {
      setIsEditMode(ownReviewId === editReviewId);
      hasSetEditMode.current = true;
    }
  }, [editMode, editReviewId, isPanel, ownReviewId]);

  useEffect(() => {
    if (reviewQuery.data && !formState.dirtyFields.rating) {
      setValue("rating", reviewQuery.data.rating);
    }
  }, [formState.dirtyFields.rating, reviewQuery.data, setValue]);

  const publishReview = async (data: TReviewFormValues) => {
    if (isPublishingRef.current) return;
    isPublishingRef.current = true;
    setIsPublishing(true);
    let reviewRequestStarted = false;
    try {
      const prepared = captureApiRef.current
        ? await captureApiRef.current.prepareForPublish()
        : {
            content: editorRef.current?.getHTML() ?? data.content ?? "",
            commit: () => {},
          };
      reviewRequestStarted = true;
      await reviewMutation.mutateAsync({
        data: {
          ...data,
          gameId: gameId,
          content: prepared.content,
        },
        onCommitted: prepared.commit,
      });
      reviewQuery.invalidate();
      if (isPanel) {
        setIsEditMode(false);
      } else if (!onSaved && !onReviewSaved) {
        // Default modal callers without a saved callback close like cancel.
        onCancel?.();
      }
    } catch {
      if (!reviewRequestStarted) {
        notifications.show({
          title: t("notifications.titles.failed"),
          message: t("review.editor.captures.publishFailed"),
          color: "red",
        });
      }
      // The mutation's onError callback already shows the save error notification.
    } finally {
      isPublishingRef.current = false;
      setIsPublishing(false);
    }
  };

  if (collectionEntryQuery.data == undefined) {
    return null;
  }

  const handleCancel = () => {
    onCancel?.();
  };

  const editorElement = (
    <GameInfoReviewEditor
      gameId={gameId}
      gameName={gameName}
      layout={layout}
      editorRef={editorRef}
      captureApiRef={captureApiRef}
      disabled={isPublishing}
      onPickerOpenChange={setPickerOpen}
      onBlur={(html) => {
        setValue("content", html);
      }}
      onUpdate={(html) => {
        setEditorContentLength(getReviewPlainTextLength(html));
      }}
    />
  );

  const publishing = isPublishing || reviewMutation.isPending;
  // The capture picker is a modal layer over the entire editor (web pane and
  // mobile sheet), so the editor chrome is hidden while it is open.
  const hideChromeForPicker = pickerOpen;

  const renderPanelEditor = () => (
    <form
      className={styles.panelEditor}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        if (pickerOpen) return;
        void handleSubmit(publishReview)(event);
      }}
    >
      {editorElement}
      {!pickerOpen ? (
        <>
          <GuildReviewLengthHint length={reviewLength} />
          <div className={styles.panelGroup}>
            <span className={styles.error}>{error?.message}</span>
            <div className={styles.ratingDesktop}>
              <GameRating
                value={rating}
                onChange={(value) =>
                  setValue("rating", value, { shouldDirty: true })
                }
                readOnly={false}
                size={"lg"}
              />
              <button
                type="submit"
                className={styles.publishButton}
                disabled={publishing || pickerOpen}
                data-loading={publishing ? "true" : "false"}
              >
                {t("actions.submit")}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </form>
  );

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
            <button
              type="button"
              disabled={pickerOpen}
              className={
                "hidden h-9 min-w-[7.5rem] rounded-md border border-brand bg-transparent px-4 text-[15px] font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex lg:items-center lg:justify-center"
              }
              onClick={() => setIsEditMode((previous) => !previous)}
            >
              {panelActionLabel}
            </button>
            {/* Mobile: plain brand label on the panel title row, so the row
                keeps the design height (the padded hit area is visual only). */}
            <button
              type="button"
              disabled={pickerOpen}
              className="-my-2 shrink-0 rounded-sm py-2 text-[13px] font-medium text-brand transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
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
            ? renderPanelEditor()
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

  return (
    <div
      className={styles.modal}
      data-slot="review-editor-modal"
      data-layout={layout}
    >
      <form
        className={styles.form}
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          if (pickerOpen) return;
          void handleSubmit(publishReview)(event);
        }}
      >
        {!hideChromeForPicker ? (
          <header
            className={styles.header}
            data-slot="review-editor-header"
            data-layout={layout}
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt=""
                className={styles.cover}
                data-slot="review-editor-cover"
              />
            ) : null}
            <div className={styles.headerText}>
              <h2 className={styles.title}>{t("review.titles.yourReview")}</h2>
              {gameName ? (
                <span className={styles.gameName}>{gameName}</span>
              ) : null}
            </div>

            {!isMobile ? (
              <div className={styles.ratingDesktop}>
                <GameRating
                  value={rating}
                  onChange={(value) =>
                    setValue("rating", value, { shouldDirty: true })
                  }
                  readOnly={false}
                  size={"lg"}
                  aria-label={t("review.editor.ratingLabel")}
                />
              </div>
            ) : null}

            {isMobile ? (
              <button
                type="submit"
                className={styles.publishButtonMobile}
                data-slot="review-editor-publish"
                data-loading={publishing ? "true" : "false"}
                disabled={publishing}
              >
                {t("review.editor.actions.publishShort")}
              </button>
            ) : null}

            <button
              type="button"
              className={styles.closeButton}
              data-slot="review-editor-close"
              aria-label={t("review.editor.actions.close")}
              onClick={handleCancel}
            >
              <IconX size={18} />
            </button>
          </header>
        ) : null}

        {isMobile && !hideChromeForPicker ? (
          <div
            className={styles.ratingMobile}
            data-slot="review-editor-rating-row"
          >
            <GameRating
              value={rating}
              onChange={(value) =>
                setValue("rating", value, { shouldDirty: true })
              }
              readOnly={false}
              size={"xl"}
              className={styles.ratingMobileStars}
              aria-label={t("review.editor.ratingLabel")}
            />
          </div>
        ) : null}

        <div className={cn(styles.body, isMobile && styles.bodyMobile)}>
          {isMobile && !hideChromeForPicker ? (
            <div className={styles.mobileMeta}>
              <GuildReviewLengthHint length={reviewLength} />
              {error?.message ? (
                <p className={styles.error}>{error.message}</p>
              ) : null}
            </div>
          ) : null}
          {editorElement}
          {!isMobile && !hideChromeForPicker ? (
            <GuildReviewLengthHint length={reviewLength} />
          ) : null}
          {!isMobile && !hideChromeForPicker && error?.message ? (
            <p className={styles.error}>{error.message}</p>
          ) : null}
        </div>

        {!isMobile && !hideChromeForPicker ? (
          <footer className={styles.footer} data-slot="review-editor-footer">
            <button
              type="button"
              className={styles.cancelButton}
              data-slot="review-editor-cancel"
              onClick={handleCancel}
            >
              {t("review.editor.actions.cancel")}
            </button>
            <button
              type="submit"
              className={styles.publishButton}
              data-slot="review-editor-publish"
              data-loading={publishing ? "true" : "false"}
              disabled={publishing}
            >
              {t("review.editor.actions.publish")}
            </button>
          </footer>
        ) : null}
      </form>
    </div>
  );
};

export { GameInfoReviewEditorView };
