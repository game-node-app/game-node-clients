import {
  GameFigureImage,
  GameRating,
  getLocalizedCollectionEntryStatusName,
  useCollectionEntry,
  useGame,
  useReviewForUserIdAndGameId,
} from "#@/components";
import { buildPresenterComponent } from "#@/context";
import { isNotFoundApiError, Link } from "#@/util";
import { Badge, Group, Skeleton, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { JournalEntryStatusDto } from "@repo/wrapper/server";
import { IconChevronRight } from "@tabler/icons-react";
import { useMemo } from "react";

export interface JournalOverviewItemProps {
  /**
   * Owner of the journal (and of the collection entry).
   * Known upfront, so game/review requests don't wait for the collection entry.
   */
  userId: string;
  targetDay: number;
  item: JournalEntryStatusDto;
}

/**
 * Data needed by a journal overview row. Shared by the default (web) item and
 * the presenters registered by the apps.
 */
function useJournalOverviewItem(userId: string, item: JournalEntryStatusDto) {
  const collectionEntryQuery = useCollectionEntry(item.collectionEntryId);

  const gameQuery = useGame(
    item.gameId,
    {
      relations: {
        cover: true,
      },
    },
    { ownerUserId: userId },
  );

  const reviewQuery = useReviewForUserIdAndGameId(userId, item.gameId);

  const platformNames = useMemo(() => {
    return collectionEntryQuery.data?.ownedPlatforms
      .map((platform) => platform.abbreviation)
      .join(" / ");
  }, [collectionEntryQuery.data?.ownedPlatforms]);

  return { collectionEntryQuery, gameQuery, reviewQuery, platformNames };
}

const DEFAULT_JournalOverviewItem = ({
  userId,
  item,
  targetDay,
}: JournalOverviewItemProps) => {
  const { t } = useTranslation();
  const { collectionEntryQuery, gameQuery, reviewQuery, platformNames } =
    useJournalOverviewItem(userId, item);

  if (isNotFoundApiError(collectionEntryQuery.error)) {
    // The entry became hidden after the overview was cached: omit the row
    // instead of keeping a spinner for content the viewer may not see.
    return null;
  }

  if (!collectionEntryQuery.data || !gameQuery.data) {
    return <Skeleton className={"w-full h-24 rounded-lg"} />;
  }

  return (
    <Link
      href={`/library/${userId}/collection/entry/${collectionEntryQuery.data.id}`}
    >
      <div className="flex w-full items-center gap-3 rounded-lg border border-line bg-paper-6 p-2.5 transition-colors hover:bg-paper-4 lg:gap-4">
        <span className="w-7 shrink-0 text-center text-xl font-bold tabular-nums text-muted">
          {targetDay}
        </span>
        <div className="w-14 shrink-0">
          <GameFigureImage
            game={gameQuery.data}
            linkProps={{ onClick: (event) => event.preventDefault() }}
          />
        </div>
        <div className="flex min-w-0 grow flex-col items-start gap-1.5">
          <Text className="w-full truncate font-bold text-foreground">
            {gameQuery.data.name}
          </Text>
          <Group gap={6}>
            <Badge size="sm" variant="light">
              {getLocalizedCollectionEntryStatusName(item.status, t)}
            </Badge>
            {platformNames && (
              <Badge size="sm" variant="light" color="gray">
                {platformNames}
              </Badge>
            )}
            {reviewQuery.data && (
              <GameRating value={reviewQuery.data.rating} size={"xs"} />
            )}
          </Group>
        </div>
        <IconChevronRight
          size={18}
          className="shrink-0 text-muted"
          aria-hidden
        />
      </div>
    </Link>
  );
};

const JournalOverviewItem = buildPresenterComponent(
  "JournalOverviewItem",
  DEFAULT_JournalOverviewItem,
);

export { JournalOverviewItem, useJournalOverviewItem };
