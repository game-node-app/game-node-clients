import { useTranslation } from "@repo/locales";
import type { JournalAchievementsYearGroup } from "@repo/wrapper/server";

interface Props {
  groups: JournalAchievementsYearGroup[];
}

/** Totals above the achievements list: unlocked, games and finished games. */
const JournalAchievementsSummary = ({ groups }: Props) => {
  const { t } = useTranslation();
  const games = groups
    .flatMap((year) => year.months)
    .flatMap((month) => month.games);
  if (games.length === 0) return null;

  const total = games.reduce((sum, game) => sum + game.achievements.length, 0);
  const played = new Set(games.map((game) => game.externalGameId));
  const finished = new Set(
    games
      .filter((game) => game.isComplete || game.isPlatinum)
      .map((game) => game.externalGameId),
  );
  const stats = [
    { label: t("journal.achievements.summary.unlocked"), value: total },
    { label: t("journal.achievements.summary.games"), value: played.size },
    { label: t("journal.achievements.summary.finished"), value: finished.size },
  ];

  return (
    <dl className="m-0 grid grid-cols-3 gap-2">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex min-w-0 flex-col-reverse rounded-lg border border-line bg-paper-6 px-3 py-2"
        >
          <dt className="text-xs text-dimmed">{stat.label}</dt>
          <dd className="m-0 text-2xl font-bold tabular-nums text-foreground">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
};

export { JournalAchievementsSummary };
