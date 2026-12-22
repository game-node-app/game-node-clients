import { useTranslation } from "@repo/locales";
import {
  IconChevronLeft,
  IconChevronRight,
  IconLock,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { CaptureGamePickerPopover } from "#@/components/captures/upload/CaptureGamePickerPopover";
import { ComposerAuthorRow } from "#@/components/captures/upload/ComposerAuthorRow";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { authClient } from "#@/components/auth/authClient";
import { cn } from "#@/util";
import {
  PostComposerEditorSurface,
  PostComposerPinnedToolbar,
  usePostComposerTiptap,
} from "./PostComposerEditor";
import { PostPrivacyReviewModal } from "./PostPrivacyReviewModal";
import {
  MAX_POST_CAPTURES,
  type PostDraftCaptureEntry,
  type PostDraftController,
} from "./usePostDraft";
import styles from "./PostComposer.module.css";

export interface PostComposerHeaderProps {
  mode: "post" | "capture";
  onModeChange: (mode: "post" | "capture") => void;
  onRequestClose: () => void;
  closeDisabled?: boolean;
}

export function PostComposerHeader({
  mode,
  onModeChange,
  onRequestClose,
  closeDisabled = false,
}: PostComposerHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className={styles.header} data-slot={"post-composer-header"}>
      <div
        className={styles.modeSwitch}
        role={"group"}
        aria-label={t("feed.composer.mode")}
      >
        <button
          type={"button"}
          className={cn(
            styles.modeItem,
            mode === "post" && styles.modeItemActive,
          )}
          aria-pressed={mode === "post"}
          data-slot={"feed-composer-mode-post"}
          onClick={() => onModeChange("post")}
        >
          <IconPencil size={14} aria-hidden />
          {t("feed.composer.post")}
        </button>
        <button
          type={"button"}
          className={cn(
            styles.modeItem,
            mode === "capture" && styles.modeItemActive,
          )}
          aria-pressed={mode === "capture"}
          data-slot={"feed-composer-mode-capture"}
          onClick={() => onModeChange("capture")}
        >
          <IconPhoto size={14} aria-hidden />
          {t("feed.composer.capture")}
        </button>
      </div>
      <button
        type={"button"}
        className={styles.iconButton}
        aria-label={t("feed.composer.close")}
        data-slot={"feed-composer-close"}
        disabled={closeDisabled}
        onClick={onRequestClose}
      >
        <IconX size={18} aria-hidden />
      </button>
    </header>
  );
}

export interface PostPrivacyStripProps {
  layout?: "web" | "mobile";
  count: number;
  onReview: () => void;
}

export function PostPrivacyStrip({
  layout = "web",
  count,
  onReview,
}: PostPrivacyStripProps) {
  const { t } = useTranslation();
  if (count <= 0) return null;
  return (
    <div
      className={cn(
        styles.privacyStrip,
        layout === "mobile" && styles.privacyStripMobile,
      )}
      data-slot={"post-composer-privacy-strip"}
    >
      <IconLock size={15} aria-hidden />
      <span>
        {count === 1
          ? t("feed.composer.privateOne")
          : t("feed.composer.privateMany", { count })}
      </span>
      <button
        type={"button"}
        className={styles.reviewButton}
        data-slot={"post-composer-review"}
        onClick={onReview}
      >
        {t("feed.composer.review")}
      </button>
    </div>
  );
}

export interface PostCaptureThumbnailsProps {
  layout?: "web" | "mobile";
  entries: PostDraftCaptureEntry[];
  onRemove: (id: string) => void;
  onMove: (id: string, delta: -1 | 1) => void;
  onAdd: () => void;
}

export function PostCaptureThumbnails({
  entries,
  onRemove,
  onMove,
  onAdd,
}: PostCaptureThumbnailsProps) {
  const { t } = useTranslation();
  const activeEntries = entries.filter((entry) => !entry.deleted);

  return (
    <div className={styles.thumbnails} data-slot={"post-capture-thumbnails"}>
      {activeEntries.map((entry, index) => {
        const position = index + 1;
        const imageSource = getCaptureImageUrl(
          entry.capture.imageUrl || entry.capture.storageKey,
        );
        const isActive = index === 0;
        return (
          <div
            key={entry.id}
            data-slot={"post-capture-thumbnail"}
            data-capture-id={entry.id}
            data-position={position}
            className={cn(
              styles.thumbnail,
              isActive && styles.thumbnailActive,
            )}
          >
            {imageSource ? (
              <img
                src={imageSource}
                alt={entry.capture.caption?.trim() || ""}
                loading={"lazy"}
                decoding={"async"}
                className={"pointer-events-none"}
                style={getCaptureCropStyle(entry.capture.crop)}
              />
            ) : null}
            <button
              type={"button"}
              className={cn(styles.thumbAction, styles.thumbRemove)}
              aria-label={t("feed.composer.removeCapture", { position })}
              onClick={() => onRemove(entry.id)}
            >
              <IconX size={12} aria-hidden />
            </button>
            <button
              type={"button"}
              className={cn(styles.thumbAction, styles.thumbBack)}
              aria-label={t("feed.composer.moveCaptureBack", { position })}
              disabled={index === 0}
              onClick={() => onMove(entry.id, -1)}
            >
              <IconChevronLeft size={12} aria-hidden />
            </button>
            <button
              type={"button"}
              className={cn(styles.thumbAction, styles.thumbForward)}
              aria-label={t("feed.composer.moveCaptureForward", { position })}
              disabled={index === activeEntries.length - 1}
              onClick={() => onMove(entry.id, 1)}
            >
              <IconChevronRight size={12} aria-hidden />
            </button>
          </div>
        );
      })}
      <button
        type={"button"}
        className={styles.addTile}
        aria-label={t("feed.composer.addCapture")}
        data-slot={"post-composer-add-capture"}
        disabled={entries.length >= MAX_POST_CAPTURES}
        onClick={onAdd}
      >
        <IconPlus size={18} aria-hidden />
      </button>
    </div>
  );
}

function DeletedCaptureSlot({
  onReplace,
  onRemove,
}: {
  onReplace: () => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.deletedSlot} data-slot={"post-deleted-capture-slot"}>
      <p className={styles.deletedTitle}>{t("feed.composer.deletedTitle")}</p>
      <div className={styles.deletedActions}>
        <button
          type={"button"}
          className={styles.deletedAction}
          data-slot={"post-deleted-replace"}
          onClick={onReplace}
        >
          {t("feed.composer.replace")}
        </button>
        <button
          type={"button"}
          className={styles.deletedAction}
          data-slot={"post-deleted-remove"}
          onClick={onRemove}
        >
          {t("feed.composer.remove")}
        </button>
      </div>
    </div>
  );
}

export interface PostDraftCaptureMosaicProps {
  layout?: "web" | "mobile";
  captures: PostDraftController["activeCaptures"];
}

export function PostDraftCaptureMosaic({
  layout = "web",
  captures,
}: PostDraftCaptureMosaicProps) {
  if (captures.length === 0) return null;
  return (
    <div
      className={cn(
        styles.mosaic,
        captures.length === 1 && styles.mosaicSingle,
        layout === "mobile" && styles.mosaicMobile,
      )}
      data-slot={"post-capture-mosaic"}
      data-layout={layout}
    >
      {captures.map((capture) => {
        const imageSource = getCaptureImageUrl(
          capture.imageUrl || capture.storageKey,
        );
        return (
          <span key={capture.id} className={styles.mosaicTile}>
            {imageSource ? (
              <img
                src={imageSource}
                alt={capture.caption?.trim() || ""}
                loading={"lazy"}
                decoding={"async"}
                style={getCaptureCropStyle(capture.crop)}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

export interface PostComposerProps {
  layout: "web" | "mobile";
  controller: PostDraftController;
  onRequestClose: () => void;
  onOpenCapturePicker: (options?: { replaceCaptureId?: string }) => void;
  /** The page already says which game the post is about. */
  gameFixed?: boolean;
  placeholder?: string;
  mode?: "post" | "capture";
  onModeChange?: (mode: "post" | "capture") => void;
  active?: boolean;
  focusRequest?: number;
}

export function PostComposer({
  layout,
  controller,
  onRequestClose,
  onOpenCapturePicker,
  gameFixed = false,
  placeholder,
  mode = "post",
  onModeChange,
  active = true,
  focusRequest = 0,
}: PostComposerProps) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const profile = useUserProfile(viewerId);
  const session = authClient.useSession();
  const username = profile.data?.username || session.data?.user.name || "";
  const { editor, rootRef } = usePostComposerTiptap(controller, {
    placeholder,
    active,
    focusRequest,
  });

  const activeEntries = controller.captures.filter((entry) => !entry.deleted);
  const deletedEntries = controller.captures.filter((entry) => entry.deleted);
  const canPublish = controller.isValid && !controller.isPublishing;
  const needsGame = controller.hasContent && !controller.game;

  const privacyModal = (
    <PostPrivacyReviewModal
      opened={controller.privacyReview.opened}
      onClose={controller.cancelPrivacyReview}
      captures={controller.privacyReview.captures}
      hasText={controller.hasText}
      onConfirm={controller.confirmPrivacyPublish}
      loading={controller.isPublishing}
    />
  );

  if (layout === "mobile") {
    return (
      <section
        className={styles.mobileRoot}
        data-slot={"post-composer"}
        data-layout={"mobile"}
      >
        <header className={styles.mobileHeader}>
          <button
            type={"button"}
            className={styles.mobileClose}
            aria-label={t("feed.composer.close")}
            data-slot={"post-composer-close"}
            disabled={controller.isPublishing}
            onClick={onRequestClose}
          >
            <IconX size={20} aria-hidden />
          </button>
          <h2 className={styles.mobileTitle}>{t("feed.composer.newPost")}</h2>
          <button
            type={"button"}
            className={styles.mobilePublish}
            data-slot={"post-composer-publish"}
            disabled={!canPublish}
            onClick={() => controller.requestPublish()}
          >
            {t("feed.composer.publish")}
          </button>
        </header>

        <div className={styles.mobileContent}>
          <ComposerAuthorRow
            userId={viewerId}
            username={username}
          >
            {!gameFixed && (
              <CaptureGamePickerPopover
                value={controller.game}
                onSelect={controller.setGame}
                size={"xs"}
                appearance={"composer"}
                className={"mt-1"}
              />
            )}
          </ComposerAuthorRow>

          <PostComposerEditorSurface
            editor={editor}
            layout={"mobile"}
            toolbarPlacement={"none"}
            rootRef={rootRef}
          />

          <PostDraftCaptureMosaic
            layout={"mobile"}
            captures={controller.activeCaptures}
          />

          {deletedEntries.map((entry) => (
            <DeletedCaptureSlot
              key={entry.id}
              onReplace={() =>
                onOpenCapturePicker({ replaceCaptureId: entry.id })
              }
              onRemove={() => controller.removeCapture(entry.id)}
            />
          ))}
        </div>

        <footer className={styles.mobilePinned}>
          {controller.privateCount > 0 ? (
            <div className={"px-4 pt-3"}>
              <PostPrivacyStrip
                layout={"mobile"}
                count={controller.privateCount}
                onReview={controller.requestPrivacyReview}
              />
            </div>
          ) : null}
          <div className={styles.mobileCapturesRow}>
            <button
              type={"button"}
              className={styles.capturesButton}
              data-slot={"post-composer-captures"}
              onClick={() => onOpenCapturePicker()}
            >
              <IconPhoto size={16} aria-hidden />
              {t("feed.composer.captures")}
            </button>
            {activeEntries.length > 0 ? (
              <span className={styles.count}>
                {t("feed.composer.count", {
                  count: activeEntries.length,
                  max: MAX_POST_CAPTURES,
                })}
              </span>
            ) : null}
            {needsGame ? (
              <span className={styles.needsGame} role={"status"}>
                {t("captures.upload.needsGameBadge")}
              </span>
            ) : null}
          </div>
          <div className={styles.mobileToolbarRow}>
            <PostComposerPinnedToolbar editor={editor} />
          </div>
        </footer>

        {privacyModal}
      </section>
    );
  }

  return (
    <section
      className={styles.card}
      data-slot={"post-composer"}
      data-layout={"web"}
    >
      {onModeChange ? (
        <PostComposerHeader
          mode={mode}
          onModeChange={onModeChange}
          onRequestClose={onRequestClose}
          closeDisabled={controller.isPublishing}
        />
      ) : null}

      <ComposerAuthorRow
        userId={viewerId}
        username={username}
        showDraftBadge
      >
        {!gameFixed && (
          <CaptureGamePickerPopover
            value={controller.game}
            onSelect={controller.setGame}
            size={"xs"}
            appearance={"composer"}
            className={"mt-1"}
          />
        )}
      </ComposerAuthorRow>

      <PostComposerEditorSurface
        editor={editor}
        layout={"web"}
        toolbarPlacement={"top"}
        rootRef={rootRef}
      />

      <PostDraftCaptureMosaic
        layout={"web"}
        captures={controller.activeCaptures}
      />

      {deletedEntries.map((entry) => (
        <DeletedCaptureSlot
          key={entry.id}
          onReplace={() => onOpenCapturePicker({ replaceCaptureId: entry.id })}
          onRemove={() => controller.removeCapture(entry.id)}
        />
      ))}

      {controller.captures.length > 0 && (
        <PostCaptureThumbnails
          entries={controller.captures}
          onRemove={controller.removeCapture}
          onMove={controller.moveCapture}
          onAdd={() => onOpenCapturePicker()}
        />
      )}

      <PostPrivacyStrip
        layout={"web"}
        count={controller.privateCount}
        onReview={controller.requestPrivacyReview}
      />

      <footer className={styles.footer}>
        <button
          type={"button"}
          className={styles.capturesButton}
          data-slot={"post-composer-captures"}
          onClick={() => onOpenCapturePicker()}
        >
          <IconPhoto size={16} aria-hidden />
          {t("feed.composer.captures")}
        </button>
        {activeEntries.length > 0 ? (
          <span className={styles.count}>
            {t("feed.composer.count", {
              count: activeEntries.length,
              max: MAX_POST_CAPTURES,
            })}
          </span>
        ) : null}
        {needsGame ? (
          <span className={styles.needsGame} role={"status"}>
            {t("captures.upload.needsGameBadge")}
          </span>
        ) : null}
        <span className={styles.spacer} />
        <button
          type={"button"}
          className={styles.cancelButton}
          data-slot={"post-composer-cancel"}
          disabled={controller.isPublishing}
          onClick={onRequestClose}
        >
          {t("feed.composer.cancel")}
        </button>
        <button
          type={"button"}
          className={styles.publishButton}
          data-slot={"post-composer-publish"}
          disabled={!canPublish}
          onClick={() => controller.requestPublish()}
        >
          {t("feed.composer.publish")}
        </button>
      </footer>

      {privacyModal}
    </section>
  );
}
