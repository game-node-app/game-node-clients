import { useTranslation } from "@repo/locales";
import type {
  CollectionEntryListItemDto,
  Game,
  GameRelatedFranchiseDto,
} from "@repo/wrapper/server";
import { IconChevronRight } from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { Modal } from "#@/util";
import { EntryRelatedGameCard } from "../primitives";

export interface CollectionEntryFranchiseCardProps {
  userId: string;
  franchise: GameRelatedFranchiseDto | null | undefined;
  games: Game[];
  /** Owner's library entries, so statuses are always the owner's (Figma R0). */
  ownerEntriesByGameId: Map<number, CollectionEntryListItemDto>;
  /** Mobile M8′/M9′ section: header outside, horizontal 124px cards. */
  compact?: boolean;
}

function getFranchiseHref(
  userId: string,
  game: Game,
  ownerEntriesByGameId: Map<number, CollectionEntryListItemDto>,
) {
  const ownerEntry = ownerEntriesByGameId.get(game.id);
  return ownerEntry
    ? `/library/${userId}/collection/entry/${ownerEntry.id}`
    : `/game/${game.id}`;
}

/**
 * W7′/W8′/M8′/M9′ "Da franquia {name}": the next four franchise games with the
 * library owner's status, and a modal listing the whole franchise. Nothing is
 * rendered for a game without a franchise.
 */
export function CollectionEntryFranchiseCard({
  userId,
  franchise,
  games,
  ownerEntriesByGameId,
  compact = false,
}: CollectionEntryFranchiseCardProps) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [opened, utils] = useDisclosure(false);

  if (!franchise || games.length === 0) return null;

  const title = t("library.entryPage.franchise.title", {
    name: franchise.name,
  });
  const firstGames = games.slice(0, 4);

  const renderCard = (game: Game, cardCompact: boolean) => {
    const ownerEntry = ownerEntriesByGameId.get(game.id);
    return (
      <EntryRelatedGameCard
        key={game.id}
        game={game}
        href={getFranchiseHref(userId, game, ownerEntriesByGameId)}
        ownerStatus={ownerEntry?.status as LibraryEntryStatus | undefined}
        compact={cardCompact}
      />
    );
  };

  const modal = (
    <Modal
      opened={opened}
      onClose={utils.close}
      title={title}
      size="xl"
      fullScreen={onMobile}
    >
      <div className="flex w-full flex-wrap gap-3">
        {games.map((game) => renderCard(game, false))}
      </div>
    </Modal>
  );

  if (compact) {
    return (
      <section
        className="flex w-full flex-col gap-2"
        data-slot="entry-franchise-card"
      >
        <div className="flex w-full items-center gap-2">
          <p className="min-w-0 truncate text-[15px] font-semibold text-nav-text">
            {title}
          </p>
          <span className="min-w-px flex-1" aria-hidden />
          <button
            type="button"
            onClick={utils.open}
            className="shrink-0 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("library.entryPage.franchise.viewAllMobile")}
          </button>
        </div>
        <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
          {games.map((game) => (
            <div key={game.id} className="w-[124px] shrink-0">
              {renderCard(game, true)}
            </div>
          ))}
        </div>
        {modal}
      </section>
    );
  }

  return (
    <section
      className="flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5"
      data-slot="entry-franchise-card"
    >
      <div className="flex w-full items-center gap-2">
        <p className="min-w-0 truncate text-[16px] font-semibold text-nav-text">
          {title}
        </p>
        <span className="min-w-px flex-1" aria-hidden />
        <button
          type="button"
          onClick={utils.open}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {t("library.entryPage.franchise.viewAll")}
          <IconChevronRight size={14} aria-hidden />
        </button>
      </div>
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        {firstGames.map((game) => renderCard(game, false))}
      </div>
      {modal}
    </section>
  );
}
