import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { useTimeToBeat } from "#@/components/game/ttb/useTimeToBeat";
import { useTranslation } from "@repo/locales";

export interface GameInfoOverviewTimeToBeatProps {
  gameId: number;
  className?: string;
}

const formatHours = (seconds: number) => `${Math.round(seconds / 3600)} h`;

/**
 * "Tempo para zerar" panel: main story, main + extras and completionist times
 * as proportional bars, with the IGDB submission count when the API has one.
 */
export function GameInfoOverviewTimeToBeat({
  gameId,
  className,
}: GameInfoOverviewTimeToBeatProps) {
  const { t } = useTranslation();
  const { data } = useTimeToBeat(gameId);

  if (!data) return null;

  const rows = [
    { key: "main", label: t("game.ttb.mainStory"), seconds: data.main },
    {
      key: "mainPlusSides",
      label: t("game.ttb.mainExtras"),
      seconds: data.mainPlusSides,
    },
    {
      key: "completionist",
      label: t("game.ttb.completionist"),
      seconds: data.completionist,
    },
  ].filter((row) => row.seconds > 0);

  if (rows.length === 0) return null;

  const longest = Math.max(...rows.map((row) => row.seconds));

  return (
    <div className={className} data-slot="overview-time-to-beat">
      <GamePanel
        title={t("game.page.overview.timeToBeat")}
        contentClassName="gap-3 lg:gap-3.5"
      >
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex w-full flex-col gap-1.5"
            data-slot="overview-ttb-row"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] text-dimmed-2">{row.label}</span>
              <span className="text-[14px] font-semibold text-foreground">
                {formatHours(row.seconds)}
              </span>
            </div>
            <GameProgressBar
              value={(row.seconds / longest) * 100}
              height={8}
              label={row.label}
            />
          </div>
        ))}
        {data.submitCount > 0 && (
          <p className="text-[12px] text-dimmed-1">
            {t("game.ttb.basedOnIgdb", { count: data.submitCount })} IGDB.
          </p>
        )}
      </GamePanel>
    </div>
  );
}
