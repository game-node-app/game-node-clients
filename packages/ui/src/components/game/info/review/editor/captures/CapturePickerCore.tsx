import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
} from "react";
import { Loader, TextInput } from "@mantine/core";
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
import { cn } from "#@/util";
import styles from "./ReviewCapturePicker.module.css";

export interface CapturePickerTexts {
  title: string;
  subtitle?: (context: {
    selectedCount: number;
    remaining: number;
    limitReached: boolean;
    layout: "web" | "mobile";
  }) => string;
  gameFilter: (context: { gameName: string; count: number }) => string;
  allGames: string;
  searchPlaceholder: string;
  searchLabel: string;
  uploadTile: string;
  uploadTileHintWeb?: string;
  uploadTileHintMobile?: string;
  cancel: string;
  addLabel: (count: number) => string;
  emptyTitle: (context: { gameName: string; filter: "game" | "all" }) => string;
  emptyBody?: string;
  emptyUpload: string;
  emptyAllGames: string;
  visibilityPrivate: string;
  visibilityFollowers: string;
  visibilitySpoiler: string;
  processing: string;
  processingHint?: string;
  loadMore: string;
  selectTileLabel: string;
  selectionWarning?: (privateCount: number) => string | null;
  footerSummary?: (selectedCount: number, max: number) => string;
}

export interface CapturePickerCoreProps {
  layout: "web" | "mobile";
  gameId?: number | null;
  gameName: string;
  /** Total number of captures this picker may keep selected. */
  maxSelectable: number;
  /** Ids preselected (in this order) when the picker opens. */
  preselectIds?: string[];
  /** Ids that can never be selected (already referenced elsewhere). */
  existingCaptureIds?: string[];
  knownCaptures?: CaptureResponseDto[];
  /** Just uploaded from this picker: selected as soon as they are processed. */
  uploadedCaptureIds?: string[];
  uploadDisabled?: boolean;
  /** Another modal (the upload flow) is on top; stop trapping keys/focus. */
  suspended?: boolean;
  texts: CapturePickerTexts;
  dataSlotPrefix?: string;
  variant?: "review" | "post";
  headerBack?: boolean;
  mobileSearchToggle?: boolean;
  embedded?: boolean;
  onCancel: () => void;
  onClose: () => void;
  onConfirm: (captureIds: string[], captures: CaptureResponseDto[]) => void;
  onUploadFiles: (files: File[]) => void;
}

/** Uploaded for the post being written: publishing it makes the capture public. */
const isForThisPost = (
  capture: CaptureResponseDto,
  variant: "review" | "post",
) => variant === "post" && !!capture.isAwaitingPost;

function CaptureTile({
  capture,
  layout,
  selected,
  order,
  disabled,
  prefix,
  variant,
  texts,
  onToggle,
}: {
  capture: CaptureResponseDto;
  layout: "web" | "mobile";
  selected: boolean;
  order: number | null;
  disabled: boolean;
  prefix: string;
  variant: "review" | "post";
  texts: CapturePickerTexts;
  onToggle: () => void;
}) {
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const visibility = capture.visibility;
  const privateBadge = isForThisPost(capture, variant)
    ? null
    : visibility === CaptureResponseDto.visibility.PRIVATE
      ? texts.visibilityPrivate
      : visibility === CaptureResponseDto.visibility.FOLLOWERS
        ? texts.visibilityFollowers
        : null;

  return (
    <button
      type="button"
      data-slot={`${prefix}-tile`}
      data-capture-id={capture.id}
      data-selected={selected ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
      data-order={order != null ? String(order) : undefined}
      data-layout={layout}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={capture.caption?.trim() || texts.selectTileLabel}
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
            <span className={styles.badge}>{texts.visibilitySpoiler}</span>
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

export function CapturePickerCore({
  layout,
  gameId = null,
  gameName,
  maxSelectable,
  preselectIds = [],
  existingCaptureIds = [],
  knownCaptures = [],
  uploadedCaptureIds = [],
  uploadDisabled = false,
  suspended = false,
  texts,
  dataSlotPrefix: prefix = "review-capture-picker",
  variant = "review",
  headerBack = false,
  mobileSearchToggle = false,
  embedded = false,
  onCancel,
  onClose,
  onConfirm,
  onUploadFiles,
}: CapturePickerCoreProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const hasGameFilter = gameId != null;
  const [filter, setFilter] = useState<"game" | "all">(
    hasGameFilter ? "game" : "all",
  );
  const [search, setSearch] = useState("");
  const [settledUploadIds, setSettledUploadIds] = useState<string[]>([]);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const summaryQuery = useUserCapturesSummary(userId);
  const currentGameCount = hasGameFilter
    ? (summaryQuery.data?.gamesBreakdown?.find(
        (entry) => entry.gameId === gameId,
      )?.count ?? 0)
    : 0;

  const capturesQuery = useUserCaptures({
    userId,
    gameId: filter === "all" || !hasGameFilter ? undefined : gameId,
    search,
    sort: "newest",
    limit: CAPTURE_PAGE_SIZE,
  });

  const loadedCaptures = useMemo(
    () => capturesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [capturesQuery.data?.pages],
  );

  const isUploadPending = uploadedCaptureIds.some(
    (id) =>
      !loadedCaptures.some((capture) => capture.id === id) &&
      !settledUploadIds.includes(id),
  );
  const processingQuery = useCaptureProcessingStatus({
    enabled: !!userId,
    active: isUploadPending,
  });
  const failedUploadIds =
    processingQuery.data?.failed
      .map((item) => item.id)
      .filter((id) => uploadedCaptureIds.includes(id)) ?? [];
  const processingItems = useMemo(() => {
    const items = processingQuery.data?.processing ?? [];
    if (filter === "all" || !hasGameFilter) return items;
    return items.filter(
      (item) => item.gameId == null || item.gameId === gameId,
    );
  }, [filter, gameId, hasGameFilter, processingQuery.data?.processing]);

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
    const knownByIdInit = new Map(
      knownCaptures.map((capture) => [capture.id, capture]),
    );
    const ids = preselectIds.filter((id) => knownByIdInit.has(id));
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

  // The picker is a modal layer: restore focus when it really unmounts.
  const previousActiveRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (typeof document === "undefined") return;
    previousActiveRef.current =
      document.activeElement as HTMLElement | null;
    return () => {
      previousActiveRef.current?.focus?.({ preventScroll: true });
    };
  }, []);

  // Trap focus and close on Escape only while this layer is on top. While the
  // upload modal is open above it, keys and focus belong to that modal.
  useEffect(() => {
    if (suspended || typeof document === "undefined") return;
    const node = dialogRef.current;
    if (!node) return;
    const getFocusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    if (!node.contains(document.activeElement)) {
      const initial = getFocusable()[0] ?? node;
      initial.focus({ preventScroll: true });
    }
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
    };
  }, [suspended]);

  // If preselected ids open before their captures hydrate, preselect the ids
  // that exist once metadata arrives (deleted ghost ids are never kept).
  const preselectKey = preselectIds.join(",");
  useEffect(() => {
    if (userInteractedRef.current) return;
    const next = preselectIds.filter((id) => knownById.has(id));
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
    // oxlint-disable-next-line react/exhaustive-deps -- only re-evaluate on capture metadata or preselection changes
  }, [preselectKey, knownById]);

  const existingIdSet = useMemo(
    () => new Set(existingCaptureIds),
    [existingCaptureIds],
  );

  const totalCapacity = Math.max(0, maxSelectable);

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
      (capture.visibility !== CaptureResponseDto.visibility.PUBLIC &&
      !isForThisPost(capture, variant)
        ? 1
        : 0),
    0,
  );

  const uploadedKey = uploadedCaptureIds.join(",");
  const processingSnapshot = processingQuery.snapshot;
  const { refetch: refetchCaptures } = capturesQuery;

  // An upload that left the processing list is ready (or failed): load it.
  useEffect(() => {
    if (!processingSnapshot) return;
    const { processing, failed } = processingSnapshot.status;
    const failedIds = failed.map((item) => item.id);
    const waiting = uploadedCaptureIds.filter(
      (id) =>
        !settledUploadIds.includes(id) &&
        !processing.some((item) => item.id === id),
    );
    if (waiting.length === 0) return;
    const settled = waiting.filter(
      (id) => failedIds.includes(id) || knownById.has(id),
    );
    if (settled.length > 0) {
      setSettledUploadIds((current) => [...current, ...settled]);
    }
    if (settled.length < waiting.length) void refetchCaptures();
    // oxlint-disable-next-line react/exhaustive-deps -- one check per poll response
  }, [processingSnapshot, uploadedKey]);

  const autoSelectedRef = useRef(new Set<string>());

  // A photo sent for another game would stay hidden behind the filters.
  useEffect(() => {
    if (!uploadedKey) return;
    setFilter("all");
    setSearch("");
  }, [uploadedKey]);

  useEffect(() => {
    const ready = uploadedCaptureIds.flatMap((id) => {
      const capture = knownById.get(id);
      return capture && !autoSelectedRef.current.has(id) ? [capture] : [];
    });
    if (ready.length === 0) return;
    userInteractedRef.current = true;
    for (const capture of ready) autoSelectedRef.current.add(capture.id);
    setSelection((current) => {
      const added = ready
        .filter((capture) => !current.ids.includes(capture.id))
        .slice(0, Math.max(0, totalCapacity - current.ids.length));
      if (added.length === 0) return current;
      return {
        ids: [...current.ids, ...added.map((capture) => capture.id)],
        byId: {
          ...current.byId,
          ...Object.fromEntries(added.map((capture) => [capture.id, capture])),
        },
      };
    });
    // oxlint-disable-next-line react/exhaustive-deps -- only re-evaluate when an upload finishes or its data arrives
  }, [uploadedKey, knownById]);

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

  const isFileDrag = (event: ReactDragEvent<HTMLElement>) =>
    event.dataTransfer?.types?.includes("Files") ?? false;

  const handleUploadDragOver = (event: ReactDragEvent<HTMLButtonElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
  };

  const handleUploadDrop = (event: ReactDragEvent<HTMLButtonElement>) => {
    if (!isFileDrag(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (uploadDisabled || limitReached) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) onUploadFiles(files);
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

  const isNextPageError = capturesQuery.isFetchNextPageError;
  const showLoadError =
    isNextPageError ||
    (capturesQuery.isError && loadedCaptures.length === 0);
  const showLoading = capturesQuery.isPending;

  const showEmpty =
    !capturesQuery.isPending &&
    !capturesQuery.isError &&
    loadedCaptures.length === 0 &&
    processingItems.length === 0;

  const showSearchInput =
    layout === "web" || !mobileSearchToggle || showMobileSearch;

  const subtitle = texts.subtitle?.({
    selectedCount,
    remaining,
    limitReached,
    layout,
  });

  const uploadHint =
    layout === "mobile"
      ? (texts.uploadTileHintMobile ?? texts.uploadTileHintWeb)
      : texts.uploadTileHintWeb;

  const selectionWarning =
    texts.selectionWarning?.(selectedPrivateCount) ?? null;
  const footerSummary = texts.footerSummary?.(selectedCount, totalCapacity);

  const pickerContent = (
    <div
      ref={dialogRef}
      data-slot={prefix}
      data-layout={layout}
      data-variant={variant}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={texts.title}
      tabIndex={-1}
    >
      <div className={styles.header}>
        {headerBack && layout === "web" ? (
          <button
            type="button"
            className={styles.iconButton}
            data-slot={`${prefix}-back`}
            aria-label={t("review.editor.actions.back")}
            onClick={onCancel}
          >
            <IconArrowLeft size={18} />
          </button>
        ) : null}
        <h2 className={styles.title}>{texts.title}</h2>
        {mobileSearchToggle && layout === "mobile" ? (
          <button
            type="button"
            className={styles.iconButton}
            data-slot={`${prefix}-search-toggle`}
            aria-label={texts.searchLabel}
            onClick={() => setShowMobileSearch((current) => !current)}
          >
            <IconSearch size={18} />
          </button>
        ) : null}
        <button
          type="button"
          className={styles.iconButton}
          data-slot={`${prefix}-close`}
          aria-label={t("review.editor.actions.close")}
          onClick={onClose}
        >
          <IconX size={18} />
        </button>
      </div>

      {subtitle ? (
        <p className={styles.subtitle} data-slot={`${prefix}-subtitle`}>
          {subtitle}
        </p>
      ) : null}

      <div className={styles.filters}>
        {hasGameFilter ? (
          <button
            type="button"
            data-slot={`${prefix}-filter-game`}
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
            {texts.gameFilter({ gameName, count: currentGameCount })}
          </button>
        ) : null}
        <button
          type="button"
          data-slot={`${prefix}-filter-all`}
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
          {texts.allGames}
        </button>
      </div>

      {showSearchInput ? (
        <div className={styles.searchRow}>
          <TextInput
            data-slot={`${prefix}-search`}
            className={styles.searchInput}
            size="sm"
            value={search}
            placeholder={texts.searchPlaceholder}
            aria-label={texts.searchLabel}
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
          <div className={styles.empty} data-slot={`${prefix}-empty`}>
            <h3 className={styles.emptyTitle}>
              {texts.emptyTitle({ gameName, filter })}
            </h3>
            {texts.emptyBody ? (
              <p className={styles.emptyBody}>{texts.emptyBody}</p>
            ) : null}
            <div className={styles.emptyActions}>
              <button
                type="button"
                className={styles.primaryButton}
                data-slot={`${prefix}-empty-upload`}
                disabled={uploadDisabled}
                onClick={openFileInput}
              >
                {texts.emptyUpload}
              </button>
              {hasGameFilter && filter === "game" ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  data-slot={`${prefix}-empty-all`}
                  onClick={() => setFilter("all")}
                >
                  {texts.emptyAllGames}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className={styles.grid}
            data-slot={`${prefix}-grid`}
            data-layout={layout}
          >
            <button
              type="button"
              data-slot={`${prefix}-upload`}
              data-disabled={limitReached || uploadDisabled ? "true" : "false"}
              className={styles.uploadTile}
              disabled={limitReached || uploadDisabled}
              onClick={openFileInput}
              onDragOver={handleUploadDragOver}
              onDrop={handleUploadDrop}
            >
              <span>{texts.uploadTile}</span>
              {uploadHint ? (
                <span className={styles.uploadTileHint}>{uploadHint}</span>
              ) : null}
            </button>

            {processingItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-slot={`${prefix}-processing-tile`}
                data-capture-id={item.id}
                className={styles.stateTile}
                disabled
              >
                <span>{texts.processing}</span>
                {texts.processingHint ? (
                  <span className={styles.uploadTileHint}>
                    {texts.processingHint}
                  </span>
                ) : null}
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
                  prefix={prefix}
                  variant={variant}
                  texts={texts}
                  onToggle={() => toggleCapture(capture)}
                />
              );
            })}
          </div>
        )}

        {showLoading ? (
          <div
            role="status"
            aria-label={t("feed.states.capturesLoading")}
            className="flex justify-center py-6"
            data-slot={`${prefix}-loading`}
          >
            <Loader size="sm" />
          </div>
        ) : null}

        {showLoadError ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-6 text-center"
            data-slot={`${prefix}-error`}
          >
            <p className="text-foreground m-0 text-sm font-semibold">
              {t("feed.states.capturesErrorTitle")}
            </p>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={capturesQuery.isFetching}
              onClick={() =>
                void (isNextPageError
                  ? capturesQuery.fetchNextPage()
                  : capturesQuery.refetch())
              }
            >
              {t("feed.states.retry")}
            </button>
          </div>
        ) : null}

        {capturesQuery.hasNextPage && !isNextPageError ? (
          <div className={styles.loadMore}>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={capturesQuery.isFetchingNextPage}
              onClick={() => void capturesQuery.fetchNextPage()}
            >
              {texts.loadMore}
            </button>
          </div>
        ) : null}
      </div>

      {failedUploadIds.length > 0 ? (
        <p
          role="alert"
          className={styles.warning}
          data-slot={`${prefix}-upload-failed`}
        >
          {t("captures.processing.failedTitle", {
            count: failedUploadIds.length,
          })}
        </p>
      ) : null}

      {selectionWarning ? (
        <p
          className={styles.warning}
          data-slot={`${prefix}-warning`}
        >
          {selectionWarning}
        </p>
      ) : null}

      <div className={styles.footer}>
        {footerSummary ? (
          <span
            className={styles.footerSummary}
            data-slot={`${prefix}-footer-summary`}
          >
            {footerSummary}
          </span>
        ) : null}
        <button
          type="button"
          className={styles.secondaryButton}
          data-slot={`${prefix}-cancel`}
          onClick={onCancel}
        >
          {texts.cancel}
        </button>
        <button
          type="button"
          className={styles.primaryButton}
          data-slot={`${prefix}-confirm`}
          disabled={selectedCount === 0}
          onClick={() => onConfirm(orderedSelected, confirmCaptures)}
        >
          {texts.addLabel(selectedCount)}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={CAPTURE_ACCEPTED_FILE_ACCEPT}
        data-slot={`${prefix}-file-input`}
        className={styles.srOnly}
        disabled={uploadDisabled}
        onChange={handleFileChange}
      />
    </div>
  );

  if (layout === "mobile") return pickerContent;

  if (embedded) {
    return (
      <div
        className={cn(styles.layer, styles.layerEmbedded)}
        data-slot={`${prefix}-layer`}
        data-layout="web"
        data-variant={variant}
      >
        {pickerContent}
      </div>
    );
  }

  return (
    <div
      className={styles.layer}
      data-slot={`${prefix}-layer`}
      data-layout="web"
      data-variant={variant}
    >
      {pickerContent}
    </div>
  );
}
