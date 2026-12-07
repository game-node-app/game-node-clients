import { useTranslation } from "@repo/locales";
import {
  CaptureResponseDto,
  CollectionEntry,
  JournalPlaylogEntryDto,
  JournalPlaylogGroupDto,
} from "@repo/wrapper/server";
import {
  IconArchive,
  IconBookmark,
  IconChevronRight,
  IconCircleCheck,
  IconHistory,
  IconPhoto,
  IconPlayerPlay,
  IconTrophy,
} from "@tabler/icons-react";
import { Skeleton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { getCaptureMomentLabelKey } from "#@/components/captures/primitives/CaptureMomentChip";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import {
  JournalPlaylogCaptures,
  getJournalGroupCaptures,
} from "#@/components/journal/playlog/JournalPlaylogCaptures";
import { JournalPlaylogView } from "#@/components/journal/playlog/JournalPlaylogView";
import { formatLibraryDate } from "#@/components/library/util/formatLibraryEntry";
import { useEntryJournalPlaylog } from "../hooks/useEntryJournalPlaylog";
import { Modal } from "#@/util";
import { cn } from "#@/util";
import { parseEntryJournalDate } from "./format";

export interface CollectionEntryJournalCardProps {
  userId: string;
  gameId: number;
  ownerName?: string;
  isOwner: boolean;
  entry?: CollectionEntry | null;
  totalPlaytimeSeconds?: number;
  /** Mobile M8′/M9′ spacing and the `showAll` journal tab. */
  compact?: boolean;
  showAll?: boolean;
}

type TimelineType =
  | JournalPlaylogEntryDto.entryStatus
  | "obtained_achievement"
  | "capture";

interface TimelineItem {
  key: string;
  type: TimelineType;
  title: string;
  subtitle: string;
  date?: string;
  /** Thumbnails of a `capture` group. */
  captures?: CaptureResponseDto[];
}

function getStatusLabelKey(status: JournalPlaylogEntryDto.entryStatus) {
  switch (status) {
    case JournalPlaylogEntryDto.entryStatus.PLAYING:
      return "library.status.playing" as const;
    case JournalPlaylogEntryDto.entryStatus.FINISHED:
      return "library.status.finished" as const;
    case JournalPlaylogEntryDto.entryStatus.PLANNED:
      return "library.status.planned" as const;
    case JournalPlaylogEntryDto.entryStatus.DROPPED:
      return "library.status.dropped" as const;
    case JournalPlaylogEntryDto.entryStatus.ONGOING:
      return "library.status.ongoing" as const;
    default:
      return "library.status.planned" as const;
  }
}

function JournalEntryIcon({ type }: { type: TimelineType }) {
  switch (type) {
    case JournalPlaylogEntryDto.entryStatus.FINISHED:
      return <IconCircleCheck size={16} aria-hidden />;
    case JournalPlaylogEntryDto.entryStatus.PLAYING:
      return <IconPlayerPlay size={16} aria-hidden />;
    case JournalPlaylogEntryDto.entryStatus.PLANNED:
      return <IconBookmark size={16} aria-hidden />;
    case JournalPlaylogEntryDto.entryStatus.DROPPED:
      return <IconArchive size={16} aria-hidden />;
    case JournalPlaylogEntryDto.entryStatus.ONGOING:
      return <IconHistory size={16} aria-hidden />;
    case "capture":
      return <IconPhoto size={16} aria-hidden />;
    default:
      return <IconTrophy size={16} aria-hidden />;
  }
}

function getTileClass(type: TimelineType) {
  if (type === JournalPlaylogEntryDto.entryStatus.FINISHED) {
    return "bg-[color-mix(in_srgb,var(--gn-status-success-text)_12%,var(--gn-paper-0))] text-status-success-text";
  }
  if (type === "obtained_achievement") {
    return "bg-nav-raised text-brand";
  }
  if (type === "capture") {
    return "bg-nav-raised text-brand";
  }
  return "bg-nav-raised text-nav-muted";
}

/**
 * W7′/W8′/M8′ journal: the game's timeline (status changes, achievements and
 * captures) capped at four entries, with the full playlog in a modal. A visitor reading a
 * private journal sees the locked state instead of an error.
 */
export function CollectionEntryJournalCard({
  userId,
  gameId,
  ownerName,
  isOwner,
  entry,
  totalPlaytimeSeconds,
  compact = false,
  showAll = false,
}: CollectionEntryJournalCardProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const onMobile = useOnMobile();
  const playlogQuery = useEntryJournalPlaylog(userId, gameId);
  const [fullOpened, fullOpenedUtils] = useDisclosure(false);

  const title = isOwner
    ? t("library.entryPage.journal.ownTitle")
    : t("library.entryPage.journal.ownerTitle", {
        username: ownerName ?? "",
      });

  const platforms = entry?.ownedPlatforms
    .map((platform) => platform.abbreviation || platform.name)
    .filter((value): value is string => !!value);
  const platformList = platforms?.length
    ? new Intl.ListFormat(language, {
        style: "long",
        type: "conjunction",
      }).format(platforms)
    : undefined;
  const playedHours =
    totalPlaytimeSeconds != null && totalPlaytimeSeconds > 0
      ? Math.max(1, Math.round(totalPlaytimeSeconds / 3600))
      : undefined;

  const items: TimelineItem[] = [];
  const groups = (playlogQuery.data ?? [])
    .map((group, index) => ({ group, index }))
    .sort((a, b) => {
      const aDate = parseEntryJournalDate(a.group.date);
      const bDate = parseEntryJournalDate(b.group.date);
      const aTime = aDate ? new Date(aDate).getTime() : a.index;
      const bTime = bDate ? new Date(bDate).getTime() : b.index;
      return bTime - aTime;
    })
    .map(({ group }) => group);

  for (const group of groups) {
    const date = parseEntryJournalDate(group.date);
    if (group.type === JournalPlaylogGroupDto.type.COLLECTION_ENTRY_STATUS) {
      for (const journalEntry of group.entries) {
        const status = journalEntry.entryStatus;
        if (!status) continue;

        const statusLabel = t(getStatusLabelKey(status));
        let itemTitle: string;
        if (status === JournalPlaylogEntryDto.entryStatus.PLAYING) {
          itemTitle = t("library.entryPage.journal.startedPlaying");
        } else if (status === JournalPlaylogEntryDto.entryStatus.PLANNED) {
          itemTitle = t("library.entryPage.journal.addedToLibrary");
        } else {
          itemTitle = t("library.entryPage.journal.statusSet", {
            status: statusLabel,
          });
        }

        let subtitle = t("library.entryPage.journal.statusSubtitle", {
          status: statusLabel,
        });
        if (status === JournalPlaylogEntryDto.entryStatus.FINISHED) {
          if (playedHours != undefined && platformList) {
            subtitle = t("library.entryPage.journal.afterPlaytime", {
              hours: t("library.cover.hours", { hours: playedHours }),
              platforms: platformList,
            });
          } else if (playedHours != undefined) {
            subtitle = t("library.entryPage.journal.afterPlaytimeNoPlatforms", {
              hours: t("library.cover.hours", { hours: playedHours }),
            });
          }
        }

        items.push({
          key: `${group.date}-${group.type}-${status}-${items.length}`,
          type: status,
          title: itemTitle,
          subtitle,
          date: parseEntryJournalDate(journalEntry.date) ?? date,
        });
      }
      continue;
    }

    if (group.type === JournalPlaylogGroupDto.type.CAPTURE) {
      const captures = getJournalGroupCaptures(group.entries);
      if (captures.length === 0) continue;

      const firstCapture = captures[0];
      const gameName =
        firstCapture.game?.name ??
        entry?.game?.name ??
        t("captures.common.unknownGame");
      const caption = firstCapture.caption?.trim();
      const moments = firstCapture.moments
        .slice(0, 2)
        .map((moment) => t(getCaptureMomentLabelKey(moment)))
        .join(" · ");

      items.push({
        key: `${group.date}-${group.type}-${items.length}`,
        type: "capture",
        title: t("library.entryPage.journal.captureTitle", {
          count: captures.length,
        }),
        subtitle:
          caption ||
          moments ||
          t("library.entryPage.journal.captureSubtitle", { game: gameName }),
        date,
        captures,
      });
      continue;
    }

    const achievements = group.entries.filter(
      (journalEntry) =>
        journalEntry.type === JournalPlaylogGroupDto.type.OBTAINED_ACHIEVEMENT,
    );
    if (achievements.length === 0) continue;
    const first = achievements[0];
    const firstAchievement = first.obtainedAchievement;
    if (!firstAchievement) continue;

    items.push({
      key: `${group.date}-${group.type}-${items.length}`,
      type: "obtained_achievement",
      title: firstAchievement.name,
      subtitle:
        achievements.length > 1
          ? t("journal.achievements.count", { count: achievements.length })
          : t("notifications.achievement.title"),
      date,
    });
  }

  const visibleItems = showAll ? items : items.slice(0, 4);

  const header = (
    <div className="flex w-full items-center gap-2">
      <p
        className={
          compact
            ? "truncate text-[15px] font-semibold text-nav-text"
            : "truncate text-[16px] font-semibold text-nav-text"
        }
      >
        {title}
      </p>
      <span className="flex-1" />
      {!showAll && items.length > 0 ? (
        <button
          type="button"
          onClick={fullOpenedUtils.open}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {t("library.entryPage.journal.viewFull")}
          <IconChevronRight size={14} aria-hidden />
        </button>
      ) : null}
    </div>
  );

  const content = playlogQuery.isLoading ? (
    <div className="flex w-full flex-col gap-2">
      <Skeleton height={36} radius="sm" />
      <Skeleton height={36} radius="sm" />
      <Skeleton height={36} radius="sm" />
    </div>
  ) : visibleItems.length === 0 ? (
    <p className="text-[13px] text-nav-muted">
      {t("library.entryPage.journal.empty")}
    </p>
  ) : (
    <ul className="flex w-full flex-col gap-1">
      {visibleItems.map((item) => {
        const date = formatLibraryDate(item.date, language);
        return (
          <li key={item.key} className="flex w-full flex-col py-2">
            <div className="flex w-full items-center gap-3">
              <span
                className={cn(
                  "flex shrink-0 items-start rounded-full p-2",
                  getTileClass(item.type),
                )}
              >
                <JournalEntryIcon type={item.type} />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="truncate text-[14px] font-medium text-nav-text">
                  {item.title}
                </p>
                <p className="truncate text-[12px] text-dimmed-1">
                  {item.subtitle}
                </p>
              </div>
              <span className="flex-1" />
              {date ? (
                <p className="shrink-0 whitespace-nowrap text-[12px] text-dimmed-1">
                  {date}
                </p>
              ) : null}
            </div>
            {item.captures && item.captures.length > 0 ? (
              <div className="mt-2 w-full sm:pl-11">
                <JournalPlaylogCaptures captures={item.captures} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section
      className={cn(
        "flex w-full flex-col border border-nav-border bg-nav-surface",
        compact ? "gap-3 rounded-[12px] p-[14px]" : "gap-4 rounded-[16px] p-5",
      )}
    >
      {header}
      {content}
      <Modal
        title={title}
        opened={fullOpened}
        onClose={fullOpenedUtils.close}
        size="xl"
        fullScreen={onMobile}
      >
        <JournalPlaylogView userId={userId} gameId={gameId} withTitle={false} />
      </Modal>
    </section>
  );
}
