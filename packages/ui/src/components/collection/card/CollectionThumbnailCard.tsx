import {
  ImageSize,
  useCollection,
  useCollectionEntriesForCollectionId,
  useGames,
} from "#@/components";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { buildPresenterComponent } from "#@/context";
import { Link } from "#@/util";
import { useTranslation } from "@repo/locales";
import { Game } from "@repo/wrapper/server";

export interface CollectionThumbnailCardProps {
  collectionId: string;
}

const SHELF_SIZE = 5;

const ShelfCover = ({ game }: { game: Game }) => {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG);

  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      onError={onError}
      alt=""
      loading="lazy"
      className="aspect-[3/4] w-full rounded-sm object-cover"
    />
  );
};

const DEFAULT_CollectionThumbnailCard = ({
  collectionId,
}: CollectionThumbnailCardProps) => {
  const { t } = useTranslation();
  const collectionQuery = useCollection(collectionId);
  const entriesQuery = useCollectionEntriesForCollectionId({
    collectionId,
    offset: 0,
    limit: SHELF_SIZE,
    orderBy: {
      addedDate: "DESC",
    },
  });

  const gameIds = entriesQuery.data?.data.map((entry) => entry.gameId) ?? [];
  const total = entriesQuery.data?.pagination.totalItems;

  const gamesQuery = useGames(
    {
      gameIds,
      relations: {
        cover: true,
      },
    },
    false,
    { ownerUserId: collectionQuery.data?.libraryUserId },
  );
  const games = gamesQuery.data?.slice(0, SHELF_SIZE) ?? [];

  return (
    <Link
      href={`/library/${collectionQuery.data?.libraryUserId}/collection/${collectionId}`}
    >
      <div className="flex h-full flex-col gap-3 rounded-lg border border-line bg-paper-6 p-3 transition-colors hover:bg-paper-4">
        <div className="grid grid-cols-5 gap-1.5" aria-hidden>
          {games.map((game) => (
            <ShelfCover key={game.id} game={game} />
          ))}
          {Array.from({ length: SHELF_SIZE - games.length }, (_, slot) => (
            <div
              key={slot}
              className="aspect-[3/4] w-full rounded-sm border border-dashed border-line-strong"
            />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-bold text-foreground">
            {collectionQuery.data?.name}
          </span>
          {total !== undefined && (
            <span className="text-sm text-dimmed">
              {t("collection.gamesCount", { count: total })}
            </span>
          )}
          {collectionQuery.data?.description && (
            <span className="line-clamp-2 text-sm text-muted">
              {collectionQuery.data.description}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const CollectionThumbnailCard = buildPresenterComponent(
  "CollectionThumbnailCard",
  DEFAULT_CollectionThumbnailCard,
);

export { CollectionThumbnailCard };
