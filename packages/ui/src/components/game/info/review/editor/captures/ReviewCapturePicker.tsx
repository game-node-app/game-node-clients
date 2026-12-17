import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { TextInput } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CaptureResponseDto } from "@repo/wrapper/server";
import { IconArrowLeft, IconSearch, IconX } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useCaptureProcessingStatus } from "#@/components/captures/hooks/useCaptureProcessingStatus";
import { useUserCaptures } from "#@/components/captures/hooks/useUserCaptures";
import { useUserCapturesSummary } from "#@/components/captures/hooks/useUserCapturesSummary";
import { CAPTURE_PAGE_SIZE } from "#@/components/captures/hooks/captureQueryKeys";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { CAPTURE_ACCEPTED_FILE_ACCEPT } from "#@/components/captures/upload/captureUploadTypes";
import { MAX_REVIEW_CAPTURE_REFERENCES } from "./reviewEditorCaptureModel";
import styles from "./ReviewCapturePicker.module.css";
import { cn } from "#@/util";

export interface ReviewCapturePickerProps {
  layout: "web" | "mobile";
  gameId: number;
  gameName: string;
  /** `add` appends new blocks; `replace` replaces the current block. */
  mode?: "add" | "replace";
  /** Ids of the block being replaced, preselected when they still exist. */
  currentBlockIds?: string[];
  /** Capture ids already referenced elsewhere in the review (duplicates blocked). */
  existingCaptureIds?: string[];
  /** References in the review that stay after this picker's selection. */
  otherReferencesCount?: number;
  /** Captures already known by the editor (review payload + loaded details). */
  knownCaptures?: CaptureResponseDto[];
  /** Blocks new uploads (e.g. while the review publish is in flight). */
  uploadDisabled?: boolean;
  onCancel: () => void;
  onClose: () => void;
  onConfirm: (captureIds: string[], captures: CaptureResponseDto[]) => void;
  onUploadFiles: (files: File[]) => void;
}

function CaptureTile({
  capture,
  layout,
  selected,
  order,
  disabled,
  onToggle,
}: {
  capture: CaptureResponseDto;
  layout: "web" | "mobile";
  selected: boolean;
  order: number | null;
  disabled: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const visibility = capture.visibility;
  const privateBadge =
    visibility === CaptureResponseDto.visibility.PRIVATE
      ? t("review.editor.picker.visibilityPrivate")
      : visibility === CaptureResponseDto.visibility.FOLLOWERS
        ? t("review.editor.picker.visibilityFollowers")
        : null;

  return (
    <button
      type="button"
      data-slot="review-capture-picker-tile"
      data-capture-id={capture.id}
      data-selected={selected ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
      data-order={order != null ? String(order) : undefined}
      data-layout={layout}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={
        capture.caption?.trim() || t("review.editor.picker.selectTileLabel")
      }
      className={styles.tile}
      onClick={onToggle}
    >
      <span className={styles.tileMedia} aria-hidden>
        {imageSource ? (
          <img
            src={imageSource}
            alt=""
            loading="lazy"
            decoding="async"
            className={styles.tileImage}
            style={getCaptureCropStyle(capture.crop)}
          />
        ) : null}
      </span>

      {(privateBadge || capture.isSpoiler) && (
        <span className={styles.tileBadges}>
          {privateBadge ? (
            <span className={styles.badge}>{privateBadge}</span>
          ) : null}
          {capture.isSpoiler ? (
            <span className={styles.badge}>
              {t("review.editor.picker.visibilitySpoiler")}
            </span>
          ) : null}
        </span>
      )}

      {selected && order != null ? (
        <span className={styles.orderBadge} aria-hidden>
          {order}
        </span>
      ) : null}
    </button>
  );
}

export function ReviewCapturePicker({
  layout,
  gameId,
  gameName,
  mode = "add",
  currentBlockIds = [],
  existingCaptureIds = [],
  otherReferencesCount = 0,
  knownCaptures = [],
  uploadDisabled = false,
  onCancel,
  onClose,
  onConfirm,
  onUploadFiles,
}: ReviewCapturePickerProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const [filter, setFilter] = useState<"game" | "all">("game");
  const [search, setSearch] = useState("");
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const summaryQuery = useUserCapturesSummary(userId);
  const currentGameCount =
    summaryQuery.data?.gamesBreakdown?.find((entry) => entry.gameId === gameId)
      ?.count ?? 0;

  const capturesQuery = useUserCaptures({
    userId,
    gameId: filter === "all" ? undefined : gameId,
    search,
    sort: "newest",
    limit: CAPTURE_PAGE_SIZE,
  });

  const loadedCaptures = useMemo(
    () => capturesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [capturesQuery.data?.pages],
  );

  const processingQuery = useCaptureProcessingStatus({ enabled: !!userId });
  const processingItems = useMemo(() => {
    const items = processingQuery.data?.processing ?? [];
    if (filter === "all") return items;
    return items.filter(
      (item) => item.gameId == null || item.gameId === gameId,
    );
  }, [filter, gameId, processingQuery.data?.processing]);

  const knownById = useMemo(() => {
    const map = new Map<string, CaptureResponseDto>();
    for (const capture of knownCaptures) map.set(capture.id, capture);
    for (const capture of loadedCaptures) map.set(capture.id, capture);
    return map;
  }, [knownCaptures, loadedCaptures]);

  const [selection, setSelection] = useState<{
    ids: string[];
    byId: Record<string, CaptureResponseDto>;
  }>(() => {
    if (mode !== "replace") return { ids: [], byId: {} };
    const knownByIdInit = new Map(
      knownCaptures.map((capture) => [capture.id, capture]),
    );
    const ids = currentBlockIds.filter((id) => knownByIdInit.has(id));
    const byId: Record<string, CaptureResponseDto> = {};
    for (const id of ids) {
      const capture = knownByIdInit.get(id);
      if (capture) byId[id] = capture;
    }
    return { ids, byId };
  });
  const selectedIds = selection.ids;
  const userInteractedRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  // The picker is a modal layer: trap focus, close on Escape and restore focus.
  useEffect(() => {
    const node = dialogRef.current;
    const previousActive =
      typeof document !== "undefined"
        ? (document.activeElement as HTMLElement | null)
        : null;
    if (!node) return;
    const getFocusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    const initial = getFocusable()[0] ?? node;
    initial.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCancelRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const index = active ? focusable.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusable[focusable.length - 1]?.focus();
        }
      } else if (index === -1 || index === focusable.length - 1) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      previousActive?.focus?.({ preventScroll: true });
    };
  }, []);

  // If the replace block opens before its captures hydrate, preselect the ids
  // that exist once metadata arrives (deleted ghost ids are never kept).
  useEffect(() => {
    if (mode !== "replace" || userInteractedRef.current) return;
    const next = currentBlockIds.filter((id) => knownById.has(id));
    setSelection((current) => {
      const same =
        current.ids.length === next.length &&
        next.every(
          (id, index) =>
            current.ids[index] === id && current.byId[id] === knownById.get(id),
        );
      if (same) return current;
      const byId: Record<string, CaptureResponseDto> = {};
      for (const id of next) {
        const capture = knownById.get(id);
        if (capture) byId[id] = capture;
      }
      return { ids: next, byId };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-evaluate on capture metadata or block changes
  }, [mode, currentBlockIds.join(","), knownById]);

  const existingIdSet = useMemo(
    () => new Set(existingCaptureIds),
    [existingCaptureIds],
  );

  const totalCapacity = Math.max(
    0,
    MAX_REVIEW_CAPTURE_REFERENCES - otherReferencesCount,
  );

  // Selection snapshots survive search/filter/pagination changes: counts and
  // the confirm payload must always describe the same selected captures.
  const resolvedSelected = useMemo(
    () =>
      selectedIds
        .map((id) => selection.byId[id] ?? knownById.get(id))
        .filter((capture): capture is CaptureResponseDto => Boolean(capture)),
    [knownById, selectedIds, selection.byId],
  );
  const selectedCount = resolvedSelected.length;
  const remaining = Math.max(0, totalCapacity - selectedCount);
  const limitReached = remaining <= 0;
  const selectionOrderById = useMemo(
    () =>
      new Map(resolvedSelected.map((capture, index) => [capture.id, index])),
    [resolvedSelected],
  );
  const selectedPrivateCount = resolvedSelected.reduce(
    (count, capture) =>
      count +
      (capture.visibility !== CaptureResponseDto.visibility.PUBLIC ? 1 : 0),
    0,
  );

  const toggleCapture = (capture: CaptureResponseDto) => {
    userInteractedRef.current = true;
    const captureId = capture.id;
    setSelection((current) => {
      if (current.ids.includes(captureId)) {
        const byId = { ...current.byId };
        delete byId[captureId];
        return {
          ids: current.ids.filter((id) => id !== captureId),
          byId,
        };
      }
      if (existingIdSet.has(captureId)) return current;
      if (totalCapacity - current.ids.length <= 0) return current;
      return {
        ids: [...current.ids, captureId],
        byId: { ...current.byId, [captureId]: capture },
      };
    });
  };

  const openFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!uploadDisabled && files.length > 0) {
      onUploadFiles(files);
    }
    event.target.value = "";
  };

  const orderedSelected = resolvedSelected.map((capture) => capture.id);
  const confirmCaptures = resolvedSelected;

  const showEmpty =
    !capturesQuery.isPending &&
    loadedCaptures.length === 0 &&
    processingItems.length === 0;

  const showSearchInput = layout === "web" || showMobileSearch;

  const subtitle = limitReached
    ? t("review.editor.picker.limitTitle")
    : layout === "mobile"
      ? t("review.editor.picker.subtitleMobile")
      : t("review.editor.picker.subtitleDesktopRemaining", {
          count: remaining,
        });

  const pickerContent = (
    <div
      ref={dialogRef}
      data-slot="review-capture-picker"
      data-layout={layout}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={t("review.editor.picker.title")}
      tabIndex={-1}
    >
      <div className={styles.header}>
        {layout === "web" ? (
          <button
            type="button"
            className={styles.iconButton}
            data-slot="review-capture-picker-back"
            aria-label={t("review.editor.actions.back")}
            onClick={onCancel}
          >
            <IconArrowLeft size={18} />
          </button>
        ) : null}
        <h2 className={styles.title}>{t("review.editor.picker.title")}</h2>
        {layout === "mobile" ? (
          <button
            type="button"
            className={styles.iconButton}
            data-slot="review-capture-picker-search-toggle"
            aria-label={t("review.editor.picker.searchLabel")}
            onClick={() => setShowMobileSearch((current) => !current)}
          >
            <IconSearch size={18} />
          </button>
        ) : null}
        <button
          type="button"
          className={styles.iconButton}
          data-slot="review-capture-picker-close"
          aria-label={t("review.editor.actions.close")}
          onClick={onClose}
        >
          <IconX size={18} />
        </button>
      </div>

      <p className={styles.subtitle} data-slot="review-capture-picker-subtitle">
        {subtitle}
      </p>

      <div className={styles.filters}>
        <button
          type="button"
          data-slot="review-capture-picker-filter-game"
          className={cn(
            styles.filterChip,
            filter === "game" && styles.filterChipActive,
          )}
          aria-pressed={filter === "game"}
          onClick={() => {
            userInteractedRef.current = true;
            setFilter("game");
          }}
        >
          {t("review.editor.picker.filterCurrentGame", {
            game: gameName,
            count: currentGameCount,
          })}
        </button>
        <button
          type="button"
          data-slot="review-capture-picker-filter-all"
          className={cn(
            styles.filterChip,
            filter === "all" && styles.filterChipActive,
          )}
          aria-pressed={filter === "all"}
          onClick={() => {
            userInteractedRef.current = true;
            setFilter("all");
          }}
        >
          {t("review.editor.picker.filterAllGames")}
        </button>
      </div>

      {showSearchInput ? (
        <div className={styles.searchRow}>
          <TextInput
            data-slot="review-capture-picker-search"
            className={styles.searchInput}
            size="sm"
            value={search}
            placeholder={t("review.editor.picker.searchPlaceholder")}
            aria-label={t("review.editor.picker.searchLabel")}
            onChange={(event) => {
              userInteractedRef.current = true;
              setSearch(event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            leftSection={<IconSearch size={16} />}
          />
        </div>
      ) : null}

      <div className={styles.body}>
        {showEmpty ? (
          <div className={styles.empty} data-slot="review-capture-picker-empty">
            <h3 className={styles.emptyTitle}>
              {t("review.editor.picker.emptyTitle", { game: gameName })}
            </h3>
            <p className={styles.emptyBody}>
              {t("review.editor.picker.emptyBody")}
            </p>
            <div className={styles.emptyActions}>
              <button
                type="button"
                className={styles.primaryButton}
                data-slot="review-capture-picker-empty-upload"
                disabled={uploadDisabled}
                onClick={openFileInput}
              >
                {t("review.editor.picker.emptyUpload")}
              </button>
              {filter === "game" ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  data-slot="review-capture-picker-empty-all"
                  onClick={() => setFilter("all")}
                >
                  {t("review.editor.picker.emptyAllGames")}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className={styles.grid}
            data-slot="review-capture-picker-grid"
            data-layout={layout}
          >
            <button
              type="button"
              data-slot="review-capture-picker-upload"
              data-disabled={limitReached || uploadDisabled ? "true" : "false"}
              className={styles.uploadTile}
              disabled={limitReached || uploadDisabled}
              onClick={openFileInput}
            >
              <span>{t("review.editor.picker.uploadTile")}</span>
              {layout === "mobile" ? (
                <span className={styles.uploadTileHint}>
                  {t("review.editor.picker.uploadTileHintMobile")}
                </span>
              ) : null}
            </button>

            {processingItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-slot="review-capture-picker-processing-tile"
                data-capture-id={item.id}
                className={styles.stateTile}
                disabled
              >
                {t("review.editor.picker.processingTile")}
              </button>
            ))}

            {loadedCaptures.map((capture) => {
              const order = selectionOrderById.get(capture.id) ?? -1;
              const isSelected = order >= 0;
              const disabled =
                !isSelected && (existingIdSet.has(capture.id) || limitReached);
              return (
                <CaptureTile
                  key={capture.id}
                  capture={capture}
                  layout={layout}
                  selected={isSelected}
                  order={isSelected ? order + 1 : null}
                  disabled={disabled}
                  onToggle={() => toggleCapture(capture)}
                />
              );
            })}
          </div>
        )}

        {capturesQuery.hasNextPage ? (
          <div className={styles.loadMore}>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => void capturesQuery.fetchNextPage()}
            >
              {t("review.editor.picker.loadMore")}
            </button>
          </div>
        ) : null}
      </div>

      {selectedPrivateCount > 0 ? (
        <p className={styles.warning} data-slot="review-capture-picker-warning">
          {t("review.editor.picker.selectionPrivateWarning", {
            count: selectedPrivateCount,
          })}
        </p>
      ) : null}

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.secondaryButton}
          data-slot="review-capture-picker-cancel"
          onClick={onCancel}
        >
          {t("review.editor.picker.cancel")}
        </button>
        <button
          type="button"
          className={styles.primaryButton}
          data-slot="review-capture-picker-confirm"
          disabled={selectedCount === 0}
          onClick={() => onConfirm(orderedSelected, confirmCaptures)}
        >
          {selectedCount === 0
            ? t("review.editor.picker.addCountZero")
            : t("review.editor.picker.addCount", {
                count: selectedCount,
              })}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        data-slot="review-capture-picker-file-input"
        className={styles.srOnly}
        disabled={uploadDisabled}
        onChange={handleFileChange}
      />
    </div>
  );

  if (layout === "mobile") return pickerContent;

  return (
    <div
      className={styles.layer}
      data-slot="review-capture-picker-layer"
      data-layout="web"
    >
      {pickerContent}
    </div>
  );
}
