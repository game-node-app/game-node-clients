import { IconChevronRight, IconEye, IconLock } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type {
  Collection,
  Game,
  LibrarySummaryCollectionDto,
} from "@repo/wrapper/server";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { cn, Link } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";

export interface LibraryMobileCollectionCardProps {
  collection: Collection;
  /** Summary facet with the count and the first covers of the custom order. */
  facet: LibrarySummaryCollectionDto | undefined;
  /** Games of the mosaic ids, read once for the whole collections tab. */
  gamesById: Map<number, Game>;
  className?: string;
}

function MosaicCover({ game, title }: { game: Game; title: string }) {
  const { t } = useTranslation();
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_SMALL_2X);

  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      alt={t("library.collection.mosaic", { title })}
      loading="lazy"
      decoding="async"
      onError={onError}
      className="size-full object-cover"
    />
  );
}

/**
 * M7 collection card: a mosaic of up to three covers from the summary
 * `gameIds` (in the collection's custom order), name, visibility icon and
 * "<n> jogos · <visibilidade>". The whole card navigates to the collection.
 */
export function LibraryMobileCollectionCard({
  collection,
  facet,
  gamesById,
  className,
}: LibraryMobileCollectionCardProps) {
  const { t } = useTranslation();
  const { ownerId } = useLibrary();
  const visibility = collection.isPublic ? "public" : "private";
  const VisibilityIcon = collection.isPublic ? IconEye : IconLock;
  const coverIds = (facet?.gameIds ?? []).slice(0, 3);
  const ownerUserId = collection.libraryUserId ?? ownerId;

  return (
    <Link
      href={`/library/${ownerUserId}/collection/${collection.id}`}
      className={cn(
        "flex w-full items-center gap-3 rounded-[14px] border border-nav-border bg-nav-surface p-2.5 transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
        className,
      )}
      data-slot="library-mobile-collection-card"
    >
      <span className="relative h-[60px] w-[84px] shrink-0" aria-hidden>
        {[0, 1, 2].map((index) => {
          const gameId = coverIds[index];
          const game = gameId != null ? gamesById.get(gameId) : undefined;

          return (
            <span
              key={index}
              className="absolute top-0.5 h-14 w-[42px] overflow-hidden rounded-md border-2 border-nav-surface bg-nav-raised"
              style={{ left: index * 20 }}
            >
              {game ? (
                <MosaicCover game={game} title={game.name ?? collection.name} />
              ) : null}
            </span>
          );
        })}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="truncate text-sm font-medium text-nav-text">
          {collection.name}
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <VisibilityIcon
            size={12}
            aria-hidden
            className="shrink-0 text-dimmed-1"
          />
          <span className="truncate text-xs text-dimmed-1">
            {t("library.collection.cardMeta", {
              count: facet?.count ?? 0,
              visibility: t(
                `library.collection.visibility.${visibility}` as never,
              ),
            })}
          </span>
        </span>
      </span>

      <IconChevronRight
        size={16}
        aria-hidden
        className="shrink-0 text-dimmed-1"
      />
    </Link>
  );
}
