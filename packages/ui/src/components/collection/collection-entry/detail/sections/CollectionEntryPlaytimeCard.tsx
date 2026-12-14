import { UserCumulativePlaytimeDto, UserPlaytime } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { IconBrandSteam, IconCloudCheck } from "@tabler/icons-react";
import { useAccumulatedPlaytimeForGame } from "#@/components/playtime/hooks/useAccumulatedPlaytimeForGame";
import { usePlaytimeForGame } from "#@/components/playtime/hooks/usePlaytimeForGame";
import {
  formatLibraryDate,
  getLibraryPlaytimeHours,
} from "#@/components/library/util/formatLibraryEntry";
import { Skeleton } from "@mantine/core";
import { formatEntryRelativeTime } from "./format";

export interface CollectionEntryPlaytimeCardProps {
  userId: string;
  gameId: number;
  ownerName?: string;
  isOwner: boolean;
  /** Mobile section (M8′/M9′): header outside a 12px card. */
  compact?: boolean;
  id?: string;
}

type PlaytimeSourceLabelKey =
  | "playtime.platforms.steam"
  | "playtime.platforms.psn"
  | "playtime.platforms.xbox"
  | "playtime.platforms.epicGames"
  | "playtime.platforms.gog"
  | "playtime.platforms.battleNet"
  | "playtime.platforms.emulator"
  | "playtime.platforms.nintendoWii"
  | "playtime.platforms.nintendoWiiU"
  | "playtime.platforms.nintendoSwitch"
  | "playtime.platforms.retroAchievements";

function getSourceLabelKey(
  source: UserPlaytime.source,
): PlaytimeSourceLabelKey {
  switch (source) {
    case UserPlaytime.source.STEAM:
      return "playtime.platforms.steam";
    case UserPlaytime.source.PSN:
      return "playtime.platforms.psn";
    case UserPlaytime.source.XBOX:
      return "playtime.platforms.xbox";
    case UserPlaytime.source.EPICGAMES:
      return "playtime.platforms.epicGames";
    case UserPlaytime.source.GOG:
      return "playtime.platforms.gog";
    case UserPlaytime.source.BATTLENET:
      return "playtime.platforms.battleNet";
    case UserPlaytime.source.EMULATOR:
      return "playtime.platforms.emulator";
    case UserPlaytime.source.NWII:
      return "playtime.platforms.nintendoWii";
    case UserPlaytime.source.NWIIU:
      return "playtime.platforms.nintendoWiiU";
    case UserPlaytime.source.NSWITCH:
      return "playtime.platforms.nintendoSwitch";
    case UserPlaytime.source.RETROACHIEVEMENTS:
      return "playtime.platforms.retroAchievements";
    default:
      return "playtime.platforms.steam";
  }
}

interface PlatformPlaytime {
  id: number;
  label: string;
  seconds: number;
}

function groupByPlatform(playtimes: UserPlaytime[]): PlatformPlaytime[] {
  const totals = new Map<number, PlatformPlaytime>();
  for (const playtime of playtimes) {
    if (!playtime.totalPlaytimeSeconds || playtime.totalPlaytimeSeconds <= 0) {
      continue;
    }
    const label = playtime.platform.abbreviation || playtime.platform.name;
    const current = totals.get(playtime.platformId);
    if (current) {
      current.seconds += playtime.totalPlaytimeSeconds;
    } else {
      totals.set(playtime.platformId, {
        id: playtime.platformId,
        label,
        seconds: playtime.totalPlaytimeSeconds,
      });
    }
  }
  return Array.from(totals.values()).sort((a, b) => b.seconds - a.seconds);
}

function latestPlaytime(playtimes: UserPlaytime[]): UserPlaytime | undefined {
  return playtimes.reduce<UserPlaytime | undefined>((latest, playtime) => {
    if (!latest) return playtime;
    return new Date(playtime.updatedAt).getTime() >
      new Date(latest.updatedAt).getTime()
      ? playtime
      : latest;
  }, undefined);
}

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[8px] bg-nav-raised px-3.5 py-3">
      <p className="truncate text-[20px] font-semibold leading-tight text-nav-text tabular-nums">
        {value}
      </p>
      <p className="text-[12px] text-dimmed-1">{label}</p>
    </div>
  );
}

function PlatformBars({
  platforms,
  compact,
}: {
  platforms: PlatformPlaytime[];
  compact: boolean;
}) {
  const { t } = useTranslation();
  const total = platforms.reduce((sum, platform) => sum + platform.seconds, 0);
  if (total <= 0) return null;

  return (
    <div className="flex w-full flex-col gap-2.5">
      {platforms.map((platform) => {
        const hours = getLibraryPlaytimeHours(platform.seconds) ?? 0;
        const width = Math.min(100, (platform.seconds / total) * 100);
        return (
          <div
            key={platform.id}
            className={
              compact
                ? "flex w-full items-center gap-[10px]"
                : "flex w-full items-center gap-3"
            }
          >
            <p
              className={
                compact
                  ? "w-[78px] shrink-0 truncate text-[13px] text-nav-muted"
                  : "w-[96px] shrink-0 truncate text-[13px] text-nav-muted"
              }
              title={platform.label}
            >
              {platform.label}
            </p>
            <div
              className={
                compact
                  ? "h-[6px] flex-1 overflow-hidden rounded-[4px] bg-nav-raised"
                  : "h-2 flex-1 overflow-hidden rounded-[4px] bg-nav-raised"
              }
              aria-hidden
            >
              <div
                className={
                  compact
                    ? "h-full rounded-[3px] bg-brand"
                    : "h-full rounded-[4px] bg-brand"
                }
                style={{ width: `${width}%` }}
              />
            </div>
            <p
              className={
                compact
                  ? "w-[40px] shrink-0 text-right text-[13px] font-medium text-nav-text tabular-nums"
                  : "w-[44px] shrink-0 text-right text-[13px] font-medium text-nav-text tabular-nums"
              }
            >
              {t("library.cover.hours", { hours })}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/**
 * W7′/W8′/M8′/M9′ "Tempo de jogo": total, sessions and last session from the
 * accumulated playtime, with the per-platform breakdown of the synced sources.
 * A game without synced playtime renders a quiet empty state, never an error.
 */
export function CollectionEntryPlaytimeCard({
  userId,
  gameId,
  ownerName,
  isOwner,
  compact = false,
  id,
}: CollectionEntryPlaytimeCardProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const playtimeQuery = usePlaytimeForGame(userId, gameId);
  const accumulatedQuery = useAccumulatedPlaytimeForGame(userId, gameId);

  const playtimes = playtimeQuery.data ?? [];
  const accumulated: UserCumulativePlaytimeDto | null | undefined =
    accumulatedQuery.data;
  const platforms = groupByPlatform(playtimes);
  const latest = latestPlaytime(playtimes);

  const summedSeconds = playtimes.reduce(
    (sum, playtime) => sum + playtime.totalPlaytimeSeconds,
    0,
  );
  const totalSeconds = Math.max(
    accumulated?.totalPlaytimeSeconds ?? 0,
    summedSeconds,
  );
  const totalHours = Math.max(0, Math.round(totalSeconds / 3600));
  const sessions = accumulated?.sessionCount;
  const lastPlayed = accumulated?.lastPlayedDate ?? latest?.lastPlayedDate;
  const isLoading = playtimeQuery.isLoading || accumulatedQuery.isLoading;
  const isInitialLoading =
    isLoading && playtimes.length === 0 && accumulated == null;
  const hasPlaytime =
    totalSeconds > 0 || (sessions ?? 0) > 0 || lastPlayed != null;
  const isEmpty = !isLoading && !hasPlaytime;

  const title = isOwner
    ? t("library.entryPage.playtime.title")
    : t("library.entryPage.playtime.ownerTitle", {
        username: ownerName ?? "",
      });
  const sourceLabel = latest ? t(getSourceLabelKey(latest.source)) : undefined;
  const ago = latest
    ? formatEntryRelativeTime(latest.updatedAt, language)
    : undefined;
  const hasSyncMeta = sourceLabel != null && ago != null;

  const sourceIcon = latest ? (
    latest.source === UserPlaytime.source.STEAM ? (
      <IconBrandSteam
        size={compact ? 13 : 14}
        className="text-dimmed-1"
        aria-hidden
      />
    ) : (
      <IconCloudCheck
        size={compact ? 13 : 14}
        className="text-dimmed-1"
        aria-hidden
      />
    )
  ) : null;

  const total = t("library.cover.hours", { hours: totalHours });
  const sessionsValue = sessions != null && sessions > 0 ? `${sessions}` : "—";
  const lastSession = formatLibraryDate(lastPlayed, language) ?? "—";

  if (compact) {
    return (
      <section id={id} className="flex w-full flex-col gap-2">
        <div className="flex w-full items-center gap-2">
          <p className="truncate text-[15px] font-semibold text-nav-text">
            {title}
          </p>
          <span className="flex-1" />
          {hasSyncMeta ? (
            <div className="flex shrink-0 items-center gap-1">
              {sourceIcon}
              <p className="text-[12px] text-dimmed-1">
                {t("library.entryPage.playtime.syncedViaShort", {
                  source: sourceLabel ?? "",
                  ago: ago ?? "",
                })}
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex w-full flex-col gap-3 rounded-[12px] border border-nav-border bg-nav-surface p-[14px]">
          {isInitialLoading ? (
            <div className="flex w-full flex-col gap-2">
              <Skeleton height={20} width="45%" radius="sm" />
              <Skeleton height={10} radius="sm" />
              <Skeleton height={10} radius="sm" />
            </div>
          ) : isEmpty ? (
            <p className="text-[13px] text-nav-muted">
              {t("library.entryPage.playtime.empty")}
            </p>
          ) : (
            <>
              <div className="flex w-full items-baseline gap-2">
                <p className="shrink-0 text-[20px] font-semibold leading-tight text-nav-text">
                  {total}
                </p>
                <p className="min-w-0 flex-1 text-[12px] text-dimmed-1">
                  {sessionsValue !== "—" && lastSession !== "—"
                    ? t("library.entryPage.playtime.summaryMeta", {
                        sessions: sessionsValue,
                        date: lastSession,
                      })
                    : sessionsValue !== "—"
                      ? t("library.entryPage.playtime.summarySessionsOnly", {
                          sessions: sessionsValue,
                        })
                      : lastSession !== "—"
                        ? t("library.entryPage.playtime.summaryLastOnly", {
                            date: lastSession,
                          })
                        : null}
                </p>
              </div>
              <PlatformBars platforms={platforms} compact />
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      id={id}
      className="flex w-full flex-col gap-4 rounded-[16px] border border-nav-border bg-nav-surface p-5"
    >
      <div className="flex w-full items-center gap-2">
        <p className="truncate text-[16px] font-semibold text-nav-text">
          {title}
        </p>
        <span className="flex-1" />
        {hasSyncMeta ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {sourceIcon}
            <p className="text-[12px] text-dimmed-1">
              {t("library.entryPage.playtime.syncedVia", {
                source: sourceLabel ?? "",
                ago: ago ?? "",
              })}
            </p>
          </div>
        ) : null}
      </div>

      {isInitialLoading ? (
        <div className="flex w-full flex-col gap-2">
          <Skeleton height={72} radius="sm" />
          <Skeleton height={10} radius="sm" />
          <Skeleton height={10} radius="sm" />
        </div>
      ) : isEmpty ? (
        <p className="text-[13px] text-nav-muted">
          {t("library.entryPage.playtime.empty")}
        </p>
      ) : (
        <>
          <div className="grid w-full grid-cols-3 gap-2.5">
            <StatTile
              value={total}
              label={t("library.entryPage.playtime.total")}
            />
            <StatTile
              value={sessionsValue}
              label={t("library.entryPage.playtime.sessions")}
            />
            <StatTile
              value={lastSession}
              label={t("library.entryPage.playtime.lastSession")}
            />
          </div>
          <PlatformBars platforms={platforms} compact={false} />
        </>
      )}
    </section>
  );
}
