import { Fragment, useState } from "react";
import { useTranslation } from "@repo/locales";
import { Game } from "@repo/wrapper/server";
import { IconChevronRight, IconPlus } from "@tabler/icons-react";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { LibraryStatusPill } from "#@/components/library/primitives/LibraryStatusPill";
import type { LibraryEntryStatus } from "#@/components/library/state";
import {
  getLibraryEntryHref,
  getLibraryGameYear,
  getLibraryPlaytimeHours,
} from "#@/components/library/util/formatLibraryEntry";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import { Link } from "#@/util";
import { cn } from "#@/util";

export interface CollectionEntryDlcsCardProps {
  userId: string;
  ownerName?: string;
  isOwner: boolean;
  dlcs: Game[];
  expansions: Game[];
  ownerEntriesByGameId: Map<number, CollectionEntryListItemDto>;
  /** Mobile section (M8′/M9′): header outside a 12px card. */
  compact?: boolean;
}

type DlcKind = "expansion" | "dlc";

interface DlcItem {
  game: Game;
  kind: DlcKind;
}

function combineDlcs(expansions: Game[], dlcs: Game[]): DlcItem[] {
  const seen = new Set<number>();
  const items: DlcItem[] = [];
  for (const game of expansions) {
    if (seen.has(game.id)) continue;
    seen.add(game.id);
    items.push({ game, kind: "expansion" });
  }
  for (const game of dlcs) {
    if (seen.has(game.id)) continue;
    seen.add(game.id);
    items.push({ game, kind: "dlc" });
  }
  return items;
}

function DlcRow({
  game,
  kind,
  ownerEntry,
  isOwner,
  compact,
}: {
  game: Game;
  kind: DlcKind;
  ownerEntry: CollectionEntryListItemDto | undefined;
  isOwner: boolean;
  compact: boolean;
}) {
  const { t } = useTranslation();
  const [addOpened, setAddOpened] = useState(false);
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  const inLibrary = ownerEntry != undefined;
  const href = ownerEntry
    ? getLibraryEntryHref(ownerEntry)
    : `/game/${game.id}`;
  const year = getLibraryGameYear(game);
  const typeLabel =
    kind === "expansion"
      ? t("library.entryPage.dlcs.expansion")
      : t("library.entryPage.dlcs.dlc");
  const hours = ownerEntry
    ? getLibraryPlaytimeHours(ownerEntry.playtimeSeconds)
    : undefined;
  const meta = (
    compact
      ? [
          typeLabel,
          year,
          inLibrary
            ? hours != undefined
              ? t("library.cover.hours", { hours })
              : undefined
            : t("library.entryPage.dlcs.notInLibrary"),
        ]
      : [
          year,
          inLibrary
            ? hours != undefined
              ? t("library.cover.hours", { hours })
              : undefined
            : t("library.entryPage.dlcs.notInLibrary"),
        ]
  )
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={cn(
        "relative flex w-full items-center gap-3",
        compact ? "px-3 py-2.5" : "py-[10px]",
      )}
      data-slot="collection-entry-dlc-row"
    >
      <Link
        href={href}
        aria-label={t("library.cover.open", { title: game.name })}
        className="absolute inset-0 z-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      />
      <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            "shrink-0 overflow-hidden rounded-[4px] border border-nav-border",
            compact ? "h-12 w-9" : "h-[53px] w-10",
            !inLibrary && "opacity-55",
          )}
        >
          <img
            src={src ?? GAME_COVER_PLACEHOLDER}
            alt={t("library.cover.coverAlt", { title: game.name })}
            loading="lazy"
            decoding="async"
            onError={onError}
            className="size-full object-cover"
          />
        </span>
        <div
          className={cn(
            "flex min-w-0 flex-col",
            compact ? "gap-[3px]" : "gap-1",
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-[14px] font-medium text-nav-text">
              {game.name}
            </p>
            {!compact ? (
              <span className="shrink-0 rounded-full bg-nav-raised px-2 py-[2px] text-[12px] font-medium text-nav-text">
                {typeLabel}
              </span>
            ) : null}
          </div>
          <p className="truncate text-[12px] text-dimmed-1">{meta}</p>
        </div>
      </div>
      <div className="pointer-events-none relative z-10 flex shrink-0 items-center gap-2">
        {ownerEntry ? (
          <LibraryStatusPill status={ownerEntry.status as LibraryEntryStatus} />
        ) : null}
        {!inLibrary && isOwner ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setAddOpened(true);
            }}
            className="pointer-events-auto inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[4px] border border-nav-border bg-nav-raised px-3 text-[14px] font-medium text-nav-text transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconPlus size={16} aria-hidden />
            {t("library.entryPage.dlcs.add")}
          </button>
        ) : null}
        {!compact ? (
          <IconChevronRight size={16} className="text-dimmed-1" aria-hidden />
        ) : null}
      </div>
      {!inLibrary && isOwner ? (
        <CollectionEntryEditModal
          gameId={game.id}
          opened={addOpened}
          onClose={() => setAddOpened(false)}
        />
      ) : null}
    </div>
  );
}

/**
 * W7′/W8′/M8′/M9′ "DLCs e expansões": expansions first, then DLCs, each row
 * showing whether it is already in the owner's library. Nothing is rendered for
 * a game without DLCs.
 */
export function CollectionEntryDlcsCard({
  userId: _userId,
  ownerName,
  isOwner,
  dlcs,
  expansions,
  ownerEntriesByGameId,
  compact = false,
}: CollectionEntryDlcsCardProps) {
  const { t } = useTranslation();
  const items = combineDlcs(expansions ?? [], dlcs ?? []);
  if (items.length === 0) return null;

  const owned = items.filter((item) =>
    ownerEntriesByGameId.has(item.game.id),
  ).length;
  const total = items.length;
  const count = compact
    ? isOwner
      ? t("library.entryPage.dlcs.countMobileOwn", { owned, total })
      : t("library.entryPage.dlcs.countMobileVisitor", {
          owned,
          total,
          username: ownerName ?? "",
        })
    : isOwner
      ? t("library.entryPage.dlcs.countOwn", { owned, total })
      : t("library.entryPage.dlcs.countVisitor", {
          owned,
          total,
          username: ownerName ?? "",
        });

  const header = (
    <div className="flex w-full items-center gap-2">
      <p
        className={
          compact
            ? "truncate text-[15px] font-semibold text-nav-text"
            : "truncate text-[16px] font-semibold text-nav-text"
        }
      >
        {t("library.entryPage.dlcs.title")}
      </p>
      <span className="flex-1" />
      <p className="shrink-0 text-[12px] text-dimmed-1">{count}</p>
    </div>
  );

  const rows = items.map((item, index) => (
    <Fragment key={item.game.id}>
      {index > 0 ? <div className="h-px w-full bg-nav-border" /> : null}
      <DlcRow
        game={item.game}
        kind={item.kind}
        ownerEntry={ownerEntriesByGameId.get(item.game.id)}
        isOwner={isOwner}
        compact={compact}
      />
    </Fragment>
  ));

  if (compact) {
    return (
      <section className="flex w-full flex-col gap-2">
        {header}
        <div className="flex w-full flex-col overflow-hidden rounded-[12px] border border-nav-border bg-nav-surface">
          {rows}
        </div>
      </section>
    );
  }

  return (
    <section className="flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5">
      {header}
      <div className="flex w-full flex-col">{rows}</div>
    </section>
  );
}
