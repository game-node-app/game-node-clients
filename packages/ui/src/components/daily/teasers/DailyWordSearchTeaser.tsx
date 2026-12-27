import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { formatDailyTime } from "#@/components/daily/util/wordSearchTime";
import { DemoBoard } from "#@/components/daily/word-search/DailyWordSearchIntro";
import { Link } from "#@/util/link";

/**
 * Today's word search: a made-up board that traces itself, or the viewer's time
 * once solved, which then points at the unlimited boards.
 */
const DailyWordSearchTeaser = () => {
  const { t } = useTranslation();
  const { entries } = useDailyTodayResults();
  const entry = entries.find(({ puzzle }) => puzzle.mode === "word-search");
  if (!entry) return null;

  const won = entry.result?.status === "won";
  const href = won ? "/daily/word-search/practice" : "/daily/word-search";

  return (
    <div className={"flex flex-1 flex-col gap-3"}>
      <div className={"flex flex-1 items-center gap-3"}>
        <Link href={href} className={"w-32 shrink-0 no-underline"}>
          <DemoBoard compact />
        </Link>
        <div className={"flex min-w-0 flex-col gap-1"}>
          <p className={"m-0 text-lg font-bold leading-snug text-foreground"}>
            {won
              ? t("daily.teaser.wordSearch.done", {
                  time: formatDailyTime(entry.result!.attempts),
                })
              : t("daily.teaser.wordSearch.title")}
          </p>
          <p className={"m-0 text-sm text-muted"}>
            {t(
              won
                ? "daily.teaser.wordSearch.more"
                : "daily.teaser.wordSearch.description",
            )}
          </p>
        </div>
      </div>
      <Link href={href} className={"block no-underline"}>
        <Button
          component={"span"}
          radius={"xl"}
          fullWidth
          variant={won ? "default" : "filled"}
        >
          {t(
            won
              ? "daily.teaser.wordSearch.unlimited"
              : "daily.teaser.wordSearch.play",
          )}
        </Button>
      </Link>
    </div>
  );
};

export { DailyWordSearchTeaser };
