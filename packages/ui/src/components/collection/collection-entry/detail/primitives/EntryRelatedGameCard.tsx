import { useTranslation } from "@repo/locales";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import type { TGameOrSearchGame } from "#@/components/game/util/types";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { LibraryStatusPill } from "#@/components/library/primitives/LibraryStatusPill";
import { cn, Link } from "#@/util";

export interface EntryRelatedGameCardProps {
  game: TGameOrSearchGame;
  /** Entry page of the related game. */
  href: string;
  /**
   * Status of the library owner for this game. `null`/`undefined` renders the
   * "not in library" text instead of the pill (Figma `Entry/Related game card`).
   */
  ownerStatus?: LibraryEntryStatus | null;
  /**
   * Mobile M9′ variant: short "Fora" label on cards without an owner status.
   */
  compact?: boolean;
  className?: string;
}

function getReleaseYear(game: TGameOrSearchGame) {
  if (!("firstReleaseDate" in game) || !game.firstReleaseDate) {
    return undefined;
  }
  const date = new Date(game.firstReleaseDate);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.getUTCFullYear();
}

/**
 * Figma `Entry/Related game card`: cover, title and a meta row with the release
 * year plus the owner's status pill (or "Fora da biblioteca" when the owner
 * does not have the game).
 */
export function EntryRelatedGameCard({
  game,
  href,
  ownerStatus,
  compact = false,
  className,
}: EntryRelatedGameCardProps) {
  const { t } = useTranslation();
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);
  const year = getReleaseYear(game);
  const notInLibrary = compact
    ? t("library.entryPage.dlcs.notInLibraryShort")
    : t("library.entryPage.dlcs.notInLibrary");

  return (
    <Link
      href={href}
      className={cn(
        "flex w-full max-w-[156px] shrink-0 flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        className,
      )}
      data-slot="entry-related-game-card"
    >
      <img
        src={src ?? GAME_COVER_PLACEHOLDER}
        alt={t("library.cover.coverAlt", { title: game.name })}
        loading="lazy"
        decoding="async"
        onError={onError}
        className="aspect-[3/4] w-full rounded-[8px] border border-nav-border bg-nav-raised object-cover"
      />
      <p className="line-clamp-1 text-[13px] font-medium text-nav-text">
        {game.name}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {year != null ? (
          <span className="text-[12px] text-dimmed-1">{year}</span>
        ) : null}
        {ownerStatus != null ? (
          <LibraryStatusPill status={ownerStatus} />
        ) : (
          <span className="text-[12px] text-dimmed-1">· {notInLibrary}</span>
        )}
      </div>
    </Link>
  );
}
