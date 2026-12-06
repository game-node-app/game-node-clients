import {
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { IconGripVertical, IconStarFilled } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import type { TGameOrSearchGame } from "#@/components/game/util/types";
import type {
  LibraryCoverSize,
  LibraryEntryStatus,
} from "#@/components/library/state";
import { cn } from "#@/util";
import { LibraryCheckbox } from "./LibraryCheckbox";
import { LibraryStatusPill } from "./LibraryStatusPill";

const COVER_SIZE_CLASSES: Record<
  LibraryCoverSize,
  { root: string; title: string; meta: string }
> = {
  s: { root: "gap-1.5", title: "text-xs", meta: "text-[10px]" },
  m: { root: "gap-2", title: "text-sm", meta: "text-xs" },
  l: { root: "gap-2", title: "text-sm", meta: "text-xs" },
  xl: { root: "gap-2", title: "text-base", meta: "text-xs" },
};

export interface LibraryCoverCardProps {
  game: TGameOrSearchGame;
  /** Overrides the visible title (defaults to `game.name`). */
  title?: string;
  /**
   * Display preference cover size (`s`/`m`/`l`/`xl`, shown as P/M/G/GG).
   * The grid owns the column width; the card scales its type.
   */
  size?: LibraryCoverSize;
  /**
   * Mobile tile presentation (Figma "Library/Mobile tile"): one inline meta
   * line without the platform glyph and the selection checkbox at the cover's
   * bottom-right, with no badges or quick actions while selecting.
   */
  mobile?: boolean;
  /** Selected state: brand border and checked checkbox. */
  selected?: boolean;
  /** The entry is open in the game panel: a neutral frame marks the card. */
  active?: boolean;
  /**
   * 1-based position in a custom-ordered collection. Shown before the title,
   * because in a ranked list the position is part of the content.
   */
  rank?: number;
  /**
   * Forces the hover layer (quick actions, hover checkbox, visitor actions).
   * Omit to let the card track pointer hover itself.
   */
  hovered?: boolean;
  /** Allows the selection checkbox (set false on visitor libraries). */
  selectable?: boolean;
  /** Shows every checkbox even without hover, while selection mode is on. */
  selectionMode?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  /** Accessible name of the checkbox; defaults to the translated title. */
  selectionLabel?: string;
  isFavorite?: boolean;
  status?: LibraryEntryStatus;
  /** Display preference "Status on cover". */
  showStatus?: boolean;
  /** Display preference "Favorite". */
  showFavorite?: boolean;
  /** Display preference "Platform and playtime". */
  showPlaytime?: boolean;
  platform?: string;
  /** Optional platform glyph shown before the platform label (desktop). */
  platformIcon?: ReactNode;
  /** Synced playtime in seconds. `0` hides the playtime from the meta line. */
  playtimeSeconds?: number;
  rating?: number | null;
  /** Display preference "Rating". */
  showRating?: boolean;
  /** Display preference "Title and year". */
  showTitle?: boolean;
  /** Quick-action buttons (status dropdown, add to collection, more) for hover. */
  quickActions?: ReactNode;
  /**
   * Visitor overlay content (the viewer's own status menu, or the "Add"
   * affordance when the game is not in the viewer's library). Visible on
   * hover, on keyboard focus and always on touch devices.
   */
  visitorActions?: ReactNode;
  /** 1-based position badge of the reorder mode. */
  orderNumber?: number;
  /** Hides every edit affordance and shows the order badge and drag grip. */
  reorder?: boolean;
  onOpen?: () => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (event: PointerEvent<HTMLElement>) => void;
  className?: string;
}

/**
 * Figma "Library/Cover card": the cover with its overlay badges and hover
 * quick actions, plus the title and the platform · playtime / rating line.
 *
 * Presentational only: status, favourite, rating and playtime come from the
 * entry; the parent decides what a click opens (panel, entry page or a
 * selection toggle) and renders the quick-action buttons in `quickActions`.
 */
export function LibraryCoverCard({
  game,
  title,
  size = "m",
  mobile = false,
  selected = false,
  active = false,
  rank,
  hovered,
  selectable = true,
  selectionMode = false,
  onSelectedChange,
  selectionLabel,
  isFavorite = false,
  status,
  showStatus = true,
  showFavorite = true,
  showPlaytime = true,
  platform,
  platformIcon,
  playtimeSeconds = 0,
  rating,
  showRating = true,
  showTitle = true,
  quickActions,
  visitorActions,
  orderNumber,
  reorder = false,
  onOpen,
  onContextMenu,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  className,
}: LibraryCoverCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const [selfHovered, setSelfHovered] = useState(false);
  const isHovered = reorder ? false : (hovered ?? selfHovered);
  const displayTitle = title ?? game.name;
  const sizeClasses = COVER_SIZE_CLASSES[size];
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  const isVisitor = visitorActions != null;
  const showCheckbox =
    selectable &&
    !isVisitor &&
    (mobile
      ? selected || selectionMode
      : selected || selectionMode || isHovered);
  const mobileSelecting = mobile && !reorder && selectionMode;
  const showTopRow = !reorder && !mobileSelecting;
  // While selecting, a click toggles the selection, so the hover shortcuts
  // (status, collection, menu) would compete with it.
  const showQuickActions =
    !selectionMode && isHovered && quickActions != null;

  const playtimeLabel =
    playtimeSeconds > 0
      ? t("library.cover.hours", {
          hours: new Intl.NumberFormat(locale, {
            maximumFractionDigits: 0,
          }).format(Math.max(1, Math.round(playtimeSeconds / 3600))),
        })
      : undefined;
  const metaText = showPlaytime
    ? platform && playtimeLabel != null
      ? t("library.cover.meta", { platform, playtime: playtimeLabel })
      : (platform ?? playtimeLabel)
    : undefined;
  const formattedRating =
    rating != null && rating > 0
      ? new Intl.NumberFormat(locale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(rating)
      : undefined;

  const handleMouseEnter = () => {
    if (hovered === undefined) {
      setSelfHovered(true);
    }
  };
  const handleMouseLeave = () => {
    if (hovered === undefined) {
      setSelfHovered(false);
    }
  };

  const cover = (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      alt={t("library.cover.coverAlt", { title: displayTitle })}
      loading="lazy"
      decoding="async"
      onError={onError}
      className="absolute inset-0 size-full object-cover"
      data-slot="library-cover-image"
    />
  );

  return (
    <article
      className={cn("flex min-w-0 flex-col", sizeClasses.root, className)}
      data-slot="library-cover-card"
      data-size={size}
      data-selected={selected || undefined}
      data-active={active || undefined}
      data-reorder={reorder || undefined}
      data-hovered={isHovered || undefined}
    >
      <div
        className={cn(
          "relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-md bg-nav-canvas p-2",
          !reorder && "group",
        )}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onContextMenu={onContextMenu}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
        onPointerCancel={onPointerCancel}
      >
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label={t("library.cover.open", { title: displayTitle })}
            className="absolute inset-0 cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-nav-canvas"
            data-slot="library-cover-open"
          >
            {cover}
          </button>
        ) : (
          <div aria-hidden className="absolute inset-0">
            {cover}
          </div>
        )}

        {selected ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-20 rounded-md border-2 border-brand"
          />
        ) : active ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 z-20 rounded-md border-2 border-nav-text"
            data-slot="library-cover-active"
          />
        ) : null}

        {showTopRow ? (
          <div className="pointer-events-none relative z-10 flex min-h-6 w-full items-center gap-1">
            {showCheckbox && !mobile ? (
              <span
                className="pointer-events-auto flex shrink-0"
                onClick={(event) => event.stopPropagation()}
              >
                <LibraryCheckbox
                  checked={selected}
                  onChange={onSelectedChange}
                  label={
                    selectionLabel ??
                    t("library.cover.select", { title: displayTitle })
                  }
                />
              </span>
            ) : null}
            {showStatus && status ? (
              <LibraryStatusPill status={status} variant="onCanvas" />
            ) : null}
            <span className="flex-1" />
            {showFavorite && isFavorite ? (
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-nav-canvas"
                data-slot="library-cover-favorite"
              >
                <IconStarFilled size={14} className="text-brand" aria-hidden />
                <span className="sr-only">{t("library.cover.favorite")}</span>
              </span>
            ) : null}
          </div>
        ) : null}

        {mobile && showCheckbox ? (
          <span
            className={cn(
              "pointer-events-auto absolute z-20 flex",
              selected ? "bottom-2 right-2" : "bottom-1.5 right-1.5",
            )}
            onClick={(event) => event.stopPropagation()}
            data-slot="library-cover-select"
          >
            <LibraryCheckbox
              checked={selected}
              onChange={onSelectedChange}
              label={
                selectionLabel ??
                t("library.cover.select", { title: displayTitle })
              }
            />
          </span>
        ) : null}

        {isVisitor ? (
          <div
            className={cn(
              "relative z-10 flex w-full items-end gap-1",
              isHovered
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100",
            )}
            data-slot="library-cover-visitor-actions"
          >
            <div className="flex min-w-0 flex-1 items-center gap-1">
              {visitorActions}
            </div>
          </div>
        ) : showQuickActions ? (
          <div
            className="pointer-events-none relative z-10 flex w-full items-end gap-1"
            data-slot="library-cover-quick-actions"
          >
            <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1">
              {quickActions}
            </div>
          </div>
        ) : null}

        {reorder && orderNumber != null ? (
          <span
            aria-label={t("library.cover.order", { position: orderNumber })}
            className="absolute right-2 top-2 z-10 flex size-6 items-center justify-center rounded-[6px] bg-nav-canvas text-xs font-bold text-nav-text"
            data-slot="library-cover-order"
          >
            {orderNumber}
          </span>
        ) : null}

        {reorder ? (
          <span
            aria-hidden
            className="absolute bottom-2 right-2 z-10 flex size-7 items-center justify-center rounded-md bg-nav-canvas text-nav-muted"
            data-slot="library-cover-drag-handle"
          >
            <IconGripVertical size={14} />
          </span>
        ) : null}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-0.5">
        {showTitle ? (
          <p
            className={cn(
              "flex w-full min-w-0 items-baseline gap-1.5 font-semibold text-nav-text",
              sizeClasses.title,
            )}
            title={displayTitle}
          >
            {rank != null ? (
              <span
                className="shrink-0 tabular-nums text-dimmed-1"
                aria-label={t("library.cover.order", { position: rank })}
                data-slot="library-cover-rank"
              >
                {rank}
              </span>
            ) : null}
            <span className="min-w-0 truncate">{displayTitle}</span>
          </p>
        ) : null}
        {metaText || (showRating && formattedRating) ? (
          mobile ? (
            <div
              className="flex w-full min-w-0 items-center gap-1"
              data-slot="library-cover-meta"
            >
              {metaText ? (
                <span
                  className={cn(
                    "min-w-0 truncate text-dimmed-1",
                    sizeClasses.meta,
                  )}
                >
                  {metaText}
                </span>
              ) : null}
              {showRating && formattedRating ? (
                <>
                  {metaText ? (
                    <span
                      aria-hidden
                      className={cn("shrink-0 text-dimmed-1", sizeClasses.meta)}
                    >
                      ·
                    </span>
                  ) : null}
                  <span
                    className="flex shrink-0 items-center gap-0.5"
                    aria-label={t("library.cover.rating", {
                      rating: formattedRating,
                    })}
                    data-slot="library-cover-rating"
                  >
                    <IconStarFilled
                      size={11}
                      className="text-brand"
                      aria-hidden
                    />
                    <span className={cn("text-dimmed-1", sizeClasses.meta)}>
                      {formattedRating}
                    </span>
                  </span>
                </>
              ) : null}
            </div>
          ) : (
            <div className="flex w-full min-w-0 items-center gap-1.5">
              {metaText ? (
                <span className="flex min-w-0 flex-1 items-center gap-1">
                  {platformIcon}
                  <span
                    className={cn(
                      "min-w-0 truncate text-dimmed-1",
                      sizeClasses.meta,
                    )}
                  >
                    {metaText}
                  </span>
                </span>
              ) : (
                <span className="flex-1" />
              )}
              {showRating && formattedRating ? (
                <span
                  className="flex shrink-0 items-center gap-0.5"
                  aria-label={t("library.cover.rating", {
                    rating: formattedRating,
                  })}
                  data-slot="library-cover-rating"
                >
                  <IconStarFilled
                    size={12}
                    className="text-brand"
                    aria-hidden
                  />
                  <span className={cn("text-nav-muted", sizeClasses.meta)}>
                    {formattedRating}
                  </span>
                </span>
              ) : null}
            </div>
          )
        ) : null}
      </div>
    </article>
  );
}
