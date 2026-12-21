import type { ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  IconArrowDown,
  IconArrowUp,
  IconHeart,
  IconMessageCircle,
  IconPhoto,
  IconPhotoStar,
  IconScissors,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureCropDto,
  type CaptureResponseDto,
  type ShowcaseSlotResponseDto,
} from "@repo/wrapper/server";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn } from "#@/util";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import { CaptureTile } from "../primitives/CaptureTile";
import {
  CAPTURE_MAX_SHOWCASE_SLOTS,
  formatCompactCount,
  formatCapturePlaytimeHours,
  getCaptureCropStyle,
  getCaptureImageUrl,
  type CaptureShowcaseLayoutValue,
} from "../util/captureConstants";

export interface CaptureShowcaseGridProps {
  layout: CaptureShowcaseLayoutValue;
  /** Slots in showcase order; only the first seven are rendered. */
  slots: ShowcaseSlotResponseDto[];
  /** Showcase caption; falls back to the hero capture caption. */
  heroCaptionOverride?: string | null;
  isOwner?: boolean;
  /**
   * Forces a preview width: `mobile` matches the compact profile layout even
   * inside a wide viewport (the editor's "Celular" toggle).
   */
  previewMode?: "desktop" | "mobile";
  onSlotClick?: (index: number, capture: CaptureResponseDto) => void;
  /** Editor mode: drag/arrow reorder, crop and remove controls. */
  editable?: boolean;
  onCropSlot?: (index: number) => void;
  onRemoveSlot?: (index: number) => void;
  onMoveSlot?: (fromIndex: number, toIndex: number) => void;
  /** Editor mode: the capture shown as profile cover gets a "Cover" badge. */
  coverCaptureId?: string | null;
  /** Editor mode: per-slot "Use as cover" toggle. */
  onToggleCoverSlot?: (index: number) => void;
  className?: string;
}

const CONTROL_BASE_CLASS =
  "focus-visible:ring-focus grid h-5 w-5 place-items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2";
const CONTROL_CLASS = `${CONTROL_BASE_CLASS} bg-media-scrim/85 text-media media-ink hover:bg-media-scrim`;
const CONTROL_ACTIVE_CLASS = `${CONTROL_BASE_CLASS} bg-brand text-on-brand`;

/** "Cover" badge on the slot that is the profile cover (editor only). */
function CoverBadge({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      className={cn(
        "bg-media-scrim/85 text-media media-ink pointer-events-none inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        className,
      )}
    >
      <IconPhotoStar size={11} aria-hidden />
      {t("captures.showcase.cover.slotBadge")}
    </span>
  );
}

interface HeroVisualProps {
  capture: CaptureResponseDto;
  crop?: CaptureCropDto | null;
  caption?: string | null;
  /**
   * The shown caption is `capture.caption` (no showcase override), so it can be
   * read in the viewer's language. Overrides are owner-written showcase copy.
   */
  captionFromCapture?: boolean;
  onClick?: () => void;
  /** Panorama/ultrawide heroes keep only caption + game + playtime. */
  compact?: boolean;
  /** Editor: this capture is the profile cover. */
  isCover?: boolean;
}

/**
 * Featured slot: full-bleed image with the crop applied, the "Destaque" badge
 * and the scrim block that carries caption, game cover, playtime and counters.
 * All copy over the artwork uses the media token pair (scrim + ink).
 */
function ShowcaseHeroVisual({
  capture,
  crop,
  caption,
  captionFromCapture = false,
  onClick,
  compact = false,
  isCover = false,
}: HeroVisualProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: captionFromCapture ? capture.id : null,
    content: captionFromCapture ? capture.caption : null,
    authorId: capture.profileUserId,
  });

  const gameName = capture.game?.name ?? t("captures.common.unknownGame");
  const imageSource = getCaptureImageUrl(
    capture.imageUrl || capture.storageKey,
  );
  const gameCover = getCaptureImageUrl(capture.game?.coverUrl);
  const hours = formatCapturePlaytimeHours(capture.playtimeMinutesAtCapture);
  const captionText = caption?.trim() || capture.caption?.trim() || null;
  const displayedCaption = captionFromCapture
    ? captionTranslation.content?.trim() || null
    : captionText;

  return (
    <div
      className={
        "bg-paper-3 absolute inset-0 isolate overflow-hidden rounded-md"
      }
    >
      {imageSource ? (
        <img
          src={imageSource}
          alt={captionText ?? gameName}
          loading={"lazy"}
          decoding={"async"}
          className={"pointer-events-none absolute inset-0 h-full w-full select-none object-cover"}
          style={getCaptureCropStyle(crop)}
        />
      ) : (
        <div className={"text-muted absolute inset-0 grid place-items-center"}>
          <IconPhoto size={28} stroke={1.5} aria-hidden />
        </div>
      )}

      <span
        className={
          "pointer-events-none absolute left-3 top-3 z-30 flex flex-wrap items-center gap-1.5"
        }
      >
        <span
          className={
            "bg-brand text-on-brand inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
          }
        >
          <IconSparkles size={12} aria-hidden />
          {t("captures.showcase.featured")}
        </span>
        {isCover && <CoverBadge className={"py-1 text-xs"} />}
      </span>

      <div
        className={
          "from-media-scrim/90 via-media-scrim/35 pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent px-3 pb-3 pt-14 sm:px-4 sm:pb-4"
        }
      >
        {displayedCaption && (
          <>
            <ContentTranslationSwap translation={captionTranslation}>
              <p
                className={
                  "text-media m-0 line-clamp-2 text-sm font-semibold sm:text-base"
                }
              >
                {displayedCaption}
              </p>
            </ContentTranslationSwap>
            {captionFromCapture && (
              <ContentTranslationToggle
                translation={captionTranslation}
                tone="media"
                className={"pointer-events-auto mt-1"}
              />
            )}
          </>
        )}
        <div className={"mt-1.5 flex min-w-0 items-center gap-2"}>
          {gameCover && (
            <img
              src={gameCover}
              alt={""}
              aria-hidden
              loading={"lazy"}
              decoding={"async"}
              className={
                "border-media/20 h-7 w-7 shrink-0 rounded border object-cover"
              }
            />
          )}
          <span className={"text-media truncate text-sm font-semibold"}>
            {gameName}
          </span>
          {hours != null && (
            <span className={"text-media-muted shrink-0 text-xs"}>
              · {t("captures.common.hoursPlayed", { hours })}
            </span>
          )}
        </div>
        {!compact && (
          <div className={"mt-2 flex flex-wrap items-center gap-1.5"}>
            {capture.moments.slice(0, 2).map((moment) => (
              <CaptureMomentChip key={moment} moment={moment} size={"xs"} />
            ))}
            <span
              className={
                "text-media-muted ml-auto inline-flex items-center gap-2.5 text-xs tabular-nums"
              }
            >
              <span className={"inline-flex items-center gap-1"}>
                <IconHeart size={12} aria-hidden />
                {formatCompactCount(capture.likesCount, language)}
              </span>
              <span className={"inline-flex items-center gap-1"}>
                <IconMessageCircle size={12} aria-hidden />
                {formatCompactCount(capture.commentsCount, language)}
              </span>
            </span>
          </div>
        )}
      </div>

      {onClick && (
        <button
          type={"button"}
          onClick={onClick}
          aria-label={gameName}
          className={
            "focus-visible:ring-focus absolute inset-0 z-10 rounded-md focus-visible:outline-none focus-visible:ring-2"
          }
        />
      )}
    </div>
  );
}

function ShowcaseEmptySlot({
  className,
  label,
}: {
  className?: string;
  label: string;
}) {
  return (
    <div
      className={cn(
        "border-line bg-paper-2/60 text-muted grid place-items-center rounded-md border border-dashed px-1 text-center",
        className,
      )}
    >
      <span className={"line-clamp-2 text-[10px] leading-tight"}>{label}</span>
    </div>
  );
}

interface SlotControlsProps {
  slotIndex: number;
  slotCount: number;
  isOwner: boolean;
  onCropSlot?: (index: number) => void;
  onRemoveSlot?: (index: number) => void;
  onMoveSlot?: (fromIndex: number, toIndex: number) => void;
  isCover?: boolean;
  onToggleCoverSlot?: (index: number) => void;
}

function SlotControls({
  slotIndex,
  slotCount,
  isOwner,
  onCropSlot,
  onRemoveSlot,
  onMoveSlot,
  isCover = false,
  onToggleCoverSlot,
}: SlotControlsProps) {
  const { t } = useTranslation();

  if (!isOwner) return null;

  return (
    <div
      className={"absolute right-1.5 top-1.5 z-40 flex items-center gap-0.5"}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <span
        className={
          "bg-media-scrim/85 text-media media-ink grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-semibold tabular-nums"
        }
      >
        {slotIndex + 1}
      </span>
      {onMoveSlot && (
        <>
          <button
            type={"button"}
            disabled={slotIndex === 0}
            onClick={() => onMoveSlot(slotIndex, slotIndex - 1)}
            aria-label={t("captures.showcase.swapWithSlot", {
              slot: slotIndex,
            })}
            className={CONTROL_CLASS}
          >
            <IconArrowUp size={12} aria-hidden />
          </button>
          <button
            type={"button"}
            disabled={slotIndex >= slotCount - 1}
            onClick={() => onMoveSlot(slotIndex, slotIndex + 1)}
            aria-label={t("captures.showcase.swapWithSlot", {
              slot: slotIndex + 2,
            })}
            className={CONTROL_CLASS}
          >
            <IconArrowDown size={12} aria-hidden />
          </button>
        </>
      )}
      {onCropSlot && (
        <button
          type={"button"}
          onClick={() => onCropSlot(slotIndex)}
          aria-label={t("captures.crop.title")}
          className={CONTROL_CLASS}
        >
          <IconScissors size={12} aria-hidden />
        </button>
      )}
      {onToggleCoverSlot && (
        <button
          type={"button"}
          aria-pressed={isCover}
          onClick={() => onToggleCoverSlot(slotIndex)}
          aria-label={t("captures.cover.setAsCover")}
          title={
            isCover
              ? t("captures.cover.isCover")
              : t("captures.cover.setAsCover")
          }
          className={isCover ? CONTROL_ACTIVE_CLASS : CONTROL_CLASS}
        >
          <IconPhotoStar size={12} aria-hidden />
        </button>
      )}
      {onRemoveSlot && (
        <button
          type={"button"}
          onClick={() => onRemoveSlot(slotIndex)}
          aria-label={t("actions.remove")}
          className={CONTROL_CLASS}
        >
          <IconX size={12} aria-hidden />
        </button>
      )}
    </div>
  );
}

interface SlotFrameProps extends SlotControlsProps {
  className?: string;
  children: ReactNode;
  /** Tiles show the cover badge in the frame; the hero shows it by its own badge. */
  showCoverBadge?: boolean;
}

function StaticSlotFrame({
  className,
  children,
  showCoverBadge = false,
  ...controls
}: SlotFrameProps) {
  return (
    <div className={cn("relative min-w-0", className)}>
      {children}
      {showCoverBadge && (
        <CoverBadge className={"absolute bottom-1.5 left-1.5 z-40"} />
      )}
      <SlotControls {...controls} />
    </div>
  );
}

function SortableSlotFrame({
  id,
  className,
  children,
  showCoverBadge = false,
  ...controls
}: SlotFrameProps & { id: string }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      {...attributes}
      {...listeners}
      className={cn(
        "focus-visible:ring-focus relative min-w-0 cursor-grab touch-manipulation select-none active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2",
        isDragging && "z-30 opacity-70",
        className,
      )}
    >
      {children}
      {showCoverBadge && (
        <CoverBadge className={"absolute bottom-1.5 left-1.5 z-40"} />
      )}
      <SlotControls {...controls} />
    </div>
  );
}

interface FrameOptions {
  hero?: boolean;
  compactHero?: boolean;
  className?: string;
}

/**
 * Showcase renderer shared by the profile section (W1/M1) and the editor
 * preview (W5). Every layout fills its cells with the non-destructive crop;
 * only the first seven slots are shown, as the API allows.
 */
export function CaptureShowcaseGrid({
  layout,
  slots,
  heroCaptionOverride,
  isOwner = false,
  previewMode,
  onSlotClick,
  editable = false,
  onCropSlot,
  onRemoveSlot,
  onMoveSlot,
  coverCaptureId = null,
  onToggleCoverSlot,
  className,
}: CaptureShowcaseGridProps) {
  const { t } = useTranslation();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
  );

  const visibleSlots = slots.slice(0, CAPTURE_MAX_SHOWCASE_SLOTS);
  const slotCount = visibleSlots.length;
  const forceMobile = previewMode === "mobile";
  const forceDesktop = previewMode === "desktop";
  /**
   * Picks classes for the forced previews: the editor is a wide window, so
   * `sm:` variants would still match in its "Mobile" preview (and not match in
   * a narrow "Desktop" one). Classes stay literal so Tailwind generates them.
   */
  const byViewport = (compact: string, wide: string, responsive: string) =>
    forceMobile ? compact : forceDesktop ? wide : responsive;
  const sortable = editable && !!onMoveSlot;
  const sortableIds = visibleSlots.map((slot) => slot.capture.id);

  const renderFrame = (index: number, options: FrameOptions = {}) => {
    const slot = visibleSlots[index];
    if (!slot) return null;

    const {
      hero = false,
      compactHero = false,
      className: frameClass,
    } = options;
    const capture = slot.capture;
    const isCover = editable && coverCaptureId === capture.id;
    const visual = hero ? (
      <ShowcaseHeroVisual
        capture={capture}
        crop={slot.crop ?? capture.crop}
        caption={heroCaptionOverride ?? capture.caption}
        // The editor previews the owner's own text, never a translation.
        captionFromCapture={!editable && !heroCaptionOverride?.trim()}
        compact={compactHero}
        isCover={isCover}
        onClick={
          editable || !onSlotClick
            ? undefined
            : () => onSlotClick(index, capture)
        }
      />
    ) : (
      <CaptureTile
        capture={capture}
        applyCrop
        // The cell sets the size; the tile's own 16:9 ratio would override the
        // insets and spill out of non-16:9 cells (collage, film).
        aspectRatio={"auto"}
        // Cells get as small as a phone's two/three-column grid, where an
        // always-visible overlay would cover most of the photo.
        metaOnHover
        className={"absolute inset-0"}
        onClick={
          editable || !onSlotClick
            ? undefined
            : () => onSlotClick(index, capture)
        }
      />
    );

    const controls: SlotControlsProps = {
      slotIndex: index,
      slotCount,
      isOwner: isOwner && editable,
      onCropSlot,
      onRemoveSlot,
      onMoveSlot,
      isCover,
      onToggleCoverSlot,
    };
    const showCoverBadge = isCover && !hero;

    if (sortable) {
      return (
        <SortableSlotFrame
          key={`${capture.id}-${index}`}
          id={capture.id}
          className={frameClass}
          showCoverBadge={showCoverBadge}
          {...controls}
        >
          {visual}
        </SortableSlotFrame>
      );
    }

    return (
      <StaticSlotFrame
        key={`${capture.id}-${index}`}
        className={frameClass}
        showCoverBadge={showCoverBadge}
        {...controls}
      >
        {visual}
      </StaticSlotFrame>
    );
  };

  const renderEmpty = (key: string, frameClass: string) =>
    editable ? (
      <ShowcaseEmptySlot
        key={key}
        className={frameClass}
        label={t("captures.showcase.dropHere")}
      />
    ) : null;

  const mosaicMobile = (
    <div className={"flex flex-col gap-2.5"}>
      {renderFrame(0, { hero: true, className: "aspect-[16/10]" })}
      {(slotCount > 1 || editable) && (
        <div className={"grid grid-cols-2 gap-2.5"}>
          {[1, 2, 3, 4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`mosaic-mobile-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const mosaicDesktop = (
    <div className={"flex flex-col gap-3"}>
      {slotCount > 1 || editable ? (
        <div className={"grid gap-3 md:grid-cols-[2fr_1fr]"}>
          {renderFrame(0, {
            hero: true,
            className:
              "aspect-[16/10] md:aspect-auto md:h-full md:min-h-[260px]",
          })}
          <div className={"grid grid-cols-2 gap-3 md:grid-cols-1"}>
            {[1, 2].map(
              (index) =>
                renderFrame(index, { className: "aspect-video" }) ??
                renderEmpty(`mosaic-side-empty-${index}`, "aspect-video"),
            )}
          </div>
        </div>
      ) : (
        renderFrame(0, { hero: true, className: "aspect-[16/10]" })
      )}
      {(slotCount > 3 || editable) && (
        <div className={"grid grid-cols-2 gap-3 sm:grid-cols-4"}>
          {[3, 4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`mosaic-bottom-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const mosaic = (
    <>
      {!forceDesktop && (
        <div className={forceMobile ? undefined : "sm:hidden"}>
          {mosaicMobile}
        </div>
      )}
      {!forceMobile && (
        <div className={forceDesktop ? undefined : "hidden sm:block"}>
          {mosaicDesktop}
        </div>
      )}
    </>
  );

  const panorama = (
    <div className={"flex flex-col gap-3"}>
      {renderFrame(0, {
        hero: true,
        compactHero: true,
        className: "aspect-[21/9]",
      })}
      {(slotCount > 1 || editable) && (
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3",
            byViewport(
              "grid-cols-2",
              "grid-cols-3",
              "grid-cols-2 sm:grid-cols-3",
            ),
          )}
        >
          {[1, 2, 3].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`panorama-row-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
      {(slotCount > 4 || editable) && (
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3",
            byViewport(
              "grid-cols-2",
              "grid-cols-3",
              "grid-cols-2 sm:grid-cols-3",
            ),
          )}
        >
          {[4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`panorama-row-two-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const film = (
    <div className={"flex flex-col gap-3"}>
      <div className={"grid grid-cols-3 gap-2.5 sm:gap-3"}>
        {[0, 1, 2].map(
          (index) =>
            renderFrame(index, { className: "aspect-[3/4]" }) ??
            renderEmpty(`film-top-empty-${index}`, "aspect-[3/4]"),
        )}
      </div>
      {(slotCount > 3 || editable) && (
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3",
            byViewport(
              "grid-cols-2",
              "grid-cols-4",
              "grid-cols-2 sm:grid-cols-4",
            ),
          )}
        >
          {[3, 4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`film-bottom-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const gridCount = editable
    ? Math.max(slotCount, CAPTURE_MAX_SHOWCASE_SLOTS)
    : slotCount;
  const grid = (
    <div
      className={cn(
        "grid gap-2.5 sm:gap-3",
        byViewport("grid-cols-2", "grid-cols-3", "grid-cols-2 sm:grid-cols-3"),
      )}
    >
      {Array.from(
        { length: gridCount },
        (_, index) =>
          renderFrame(index, { className: "aspect-video" }) ??
          renderEmpty(`grid-empty-${index}`, "aspect-video"),
      )}
    </div>
  );

  const collageCells = [
    byViewport(
      "col-span-2 aspect-[4/5]",
      "col-span-2 row-span-2 h-full",
      "col-span-2 aspect-[4/5] sm:row-span-2 sm:aspect-auto sm:h-full",
    ),
    byViewport(
      "col-span-2 aspect-video",
      "col-span-2 h-full",
      "col-span-2 aspect-video sm:aspect-auto sm:h-full",
    ),
    byViewport(
      "aspect-square",
      "h-full",
      "aspect-square sm:aspect-auto sm:h-full",
    ),
    byViewport(
      "aspect-square",
      "h-full",
      "aspect-square sm:aspect-auto sm:h-full",
    ),
  ];

  const collage = (
    <div className={"flex flex-col gap-2.5 sm:gap-3"}>
      <div
        className={byViewport(
          "grid grid-cols-2 gap-2.5",
          "grid h-[420px] grid-cols-4 grid-rows-2 gap-3",
          "grid grid-cols-2 gap-2.5 sm:h-[420px] sm:grid-cols-4 sm:grid-rows-2 sm:gap-3",
        )}
      >
        {collageCells.map(
          (cellClass, index) =>
            renderFrame(index, { className: cellClass }) ??
            renderEmpty(`collage-empty-${index}`, cellClass),
        )}
      </div>
      {(slotCount > 4 || editable) && (
        <div className={"grid grid-cols-3 gap-2.5 sm:gap-3"}>
          {[4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`collage-bottom-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const ultrawide = (
    <div className={"flex flex-col gap-3"}>
      {renderFrame(0, {
        hero: true,
        compactHero: true,
        className: "aspect-[21/9]",
      })}
      {(slotCount > 1 || editable) && (
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3",
            byViewport(
              "grid-cols-2",
              "grid-cols-6",
              "grid-cols-2 sm:grid-cols-6",
            ),
          )}
        >
          {[1, 2, 3, 4, 5, 6].map(
            (index) =>
              renderFrame(index, { className: "aspect-video" }) ??
              renderEmpty(`ultrawide-empty-${index}`, "aspect-video"),
          )}
        </div>
      )}
    </div>
  );

  const layouts: Record<CaptureShowcaseLayoutValue, ReactNode> = {
    mosaic,
    panorama,
    film,
    grid,
    collage,
    ultrawide,
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;

    const fromIndex = sortableIds.indexOf(String(active.id));
    const toIndex = sortableIds.indexOf(String(over.id));

    if (fromIndex >= 0 && toIndex >= 0) {
      onMoveSlot?.(fromIndex, toIndex);
    }
  };

  const body = layouts[layout] ?? layouts.mosaic;

  return (
    <div
      className={cn("w-full", className)}
      data-layout={layout}
      data-owner={isOwner}
      data-slot="capture-showcase-grid"
    >
      {sortable ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
            {body}
          </SortableContext>
        </DndContext>
      ) : (
        body
      )}
    </div>
  );
}
