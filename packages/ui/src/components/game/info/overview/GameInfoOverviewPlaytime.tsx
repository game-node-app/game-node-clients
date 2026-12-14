import { useUserId } from "#@/components/auth/hooks/useUserId";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { usePlaytimeForGame } from "#@/components/playtime/hooks/usePlaytimeForGame";
import { PlaytimeSubmitForm } from "#@/components/playtime/PlaytimeSubmitForm";
import { getServerStoredIcon } from "#@/util";
import { Modal } from "#@/util/modal";
import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { UserPlaytime } from "@repo/wrapper/server";
import dayjs from "dayjs";

const SOURCE_LABEL_KEYS = {
  [UserPlaytime.source.STEAM]: "playtime.platforms.steam",
  [UserPlaytime.source.PSN]: "playtime.platforms.psn",
  [UserPlaytime.source.XBOX]: "playtime.platforms.xbox",
  [UserPlaytime.source.EPICGAMES]: "playtime.platforms.epicGames",
  [UserPlaytime.source.GOG]: "playtime.platforms.gog",
  [UserPlaytime.source.BATTLENET]: "playtime.platforms.battleNet",
  [UserPlaytime.source.EMULATOR]: "playtime.platforms.emulator",
  [UserPlaytime.source.NWII]: "playtime.platforms.nintendoWii",
  [UserPlaytime.source.NWIIU]: "playtime.platforms.nintendoWiiU",
  [UserPlaytime.source.NSWITCH]: "playtime.platforms.nintendoSwitch",
  [UserPlaytime.source.RETROACHIEVEMENTS]: "playtime.platforms.retroAchievements",
} as const satisfies Record<UserPlaytime.source, string>;

const formatHours = (seconds: number) => `${Math.ceil(seconds / 3600)} h`;

export interface GameInfoOverviewPlaytimeProps {
  gameId: number;
  className?: string;
}

interface PlaytimeStat {
  key: string;
  value: string;
  label: string;
}

/**
 * "Suas sessões de jogo" panel (signed-in viewers): total time, the last two
 * weeks, the last played day, the importing source and the add-session modal.
 */
export function GameInfoOverviewPlaytime({
  gameId,
  className,
}: GameInfoOverviewPlaytimeProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const [submitOpened, submitUtils] = useDisclosure(false);
  const playtimes = usePlaytimeForGame(userId, gameId).data;

  if (!userId) return null;

  const totalSeconds =
    playtimes?.reduce(
      (total, playtime) => total + (playtime.totalPlaytimeSeconds ?? 0),
      0,
    ) ?? 0;
  const recentSeconds =
    playtimes?.reduce(
      (total, playtime) => total + (playtime.recentPlaytimeSeconds ?? 0),
      0,
    ) ?? 0;
  const lastPlayedDate =
    playtimes
      ?.map((playtime) => playtime.lastPlayedDate)
      .filter((date): date is string => !!date)
      .sort((a, b) => b.localeCompare(a))
      .at(0) ?? null;

  // The chip names the source most of the tracked time comes from.
  const mainSource =
    playtimes == undefined || playtimes.length === 0
      ? undefined
      : [...playtimes].sort(
          (a, b) => b.totalPlaytimeSeconds - a.totalPlaytimeSeconds,
        )[0].source;

  const stats: PlaytimeStat[] = [
    totalSeconds > 0 && {
      key: "total",
      value: formatHours(totalSeconds),
      label: t("game.page.overview.sessionsTotal"),
    },
    recentSeconds > 0 && {
      key: "recent",
      value: formatHours(recentSeconds),
      label: t("game.page.overview.sessionsRecent"),
    },
    lastPlayedDate != null && {
      key: "lastPlayed",
      value: dayjs(lastPlayedDate).format("DD/MM"),
      label: t("game.page.overview.sessionsLastPlayed"),
    },
  ].filter((stat): stat is PlaytimeStat => !!stat);

  const sourceLabel =
    mainSource != undefined ? t(SOURCE_LABEL_KEYS[mainSource]) : undefined;

  return (
    <div className={className} data-slot="overview-playtime">
      <Modal
        opened={submitOpened}
        onClose={submitUtils.close}
        title={t("playtime.titles.submitPlaySession")}
      >
        <PlaytimeSubmitForm gameId={gameId} onClose={submitUtils.close} />
      </Modal>
      <GamePanel title={t("playtime.titles.yourPlaySessions")}>
        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:gap-7">
          {stats.length > 0 ? (
            <div className="flex w-full items-start gap-2 lg:w-auto lg:gap-7">
              {stats.map((stat) => (
                <div
                  key={stat.key}
                  className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-none"
                >
                  <span className="text-[22px] leading-[26px] font-semibold text-foreground lg:text-[28px] lg:leading-8">
                    {stat.value}
                  </span>
                  <span className="text-[11px] text-dimmed-2 lg:text-[12px]">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-dimmed-2">
              {t("playtime.hints.noPlaySessions")}
            </p>
          )}

          {/* Desktop pushes the source chip and the button to the right. */}
          <div className="hidden lg:block lg:flex-1" />
          {sourceLabel != undefined && (
            <div className="flex items-center gap-2 lg:rounded-lg lg:bg-nav-raised lg:px-3 lg:py-2">
              <img
                src={getServerStoredIcon(mainSource!.toLowerCase())}
                alt=""
                className="size-4 object-contain lg:size-[18px]"
              />
              <span className="text-[12px] text-dimmed-2 lg:hidden">
                {t("game.page.overview.sessionsSource", {
                  source: sourceLabel,
                })}
              </span>
              <span className="hidden text-[13px] font-medium text-foreground lg:inline">
                {sourceLabel}
              </span>
            </div>
          )}
          <Button
            variant="outline"
            color="brand"
            radius="md"
            onClick={submitUtils.open}
            className="h-11 w-full text-[16px] font-semibold lg:h-10 lg:w-auto lg:min-w-[184px]"
          >
            {t("playtime.buttons.addSession")}
          </Button>
        </div>
      </GamePanel>
    </div>
  );
}
