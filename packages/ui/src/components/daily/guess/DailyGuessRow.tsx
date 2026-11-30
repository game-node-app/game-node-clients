import { Group, Image, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconPlayerSkipForward } from "@tabler/icons-react";
import { DailyGuessFeedbackDto, Game } from "@repo/wrapper/server";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { DAILY_RESULT_STYLES } from "#@/components/daily/util/dailyModes";

interface Props {
  feedback: DailyGuessFeedbackDto;
  /** The guessed game, for its cover and year. */
  game?: Game;
}

const DailyGuessRow = ({ feedback, game }: Props) => {
  const { t } = useTranslation();
  const correct = feedback.result === "correct";
  const year = game?.firstReleaseDate
    ? new Date(game.firstReleaseDate).getFullYear()
    : undefined;
  const { color, labelKey } = DAILY_RESULT_STYLES[feedback.result];
  const hasCommonTraits =
    feedback.gameId != null &&
    !correct &&
    (feedback.commonGenres.length > 0 || feedback.commonPlatforms.length > 0);

  return (
    <Paper
      withBorder
      radius={10}
      px={12}
      py={10}
      className={"flex flex-col gap-2 !bg-paper-8"}
      style={
        correct
          ? { borderColor: "var(--mantine-color-teal-filled)" }
          : undefined
      }
    >
      <Group className={"justify-between flex-nowrap gap-3"}>
        <Group className={"flex-1 min-w-0 flex-nowrap gap-3"}>
          {feedback.gameId == null ? (
            <ThemeIcon
              variant={"light"}
              color={"gray"}
              w={32}
              h={42}
              radius={4}
              aria-hidden
            >
              <IconPlayerSkipForward size={16} />
            </ThemeIcon>
          ) : (
            <Image
              src={
                getSizedImageUrl(getCoverUrl(game), ImageSize.COVER_SMALL) ??
                "/img/game_placeholder.jpeg"
              }
              alt={""}
              w={32}
              h={42}
              radius={4}
              className={"shrink-0"}
            />
          )}
          <Stack className={"gap-0 min-w-0"}>
            <Text fz={15} fw={600} className={"truncate"}>
              {feedback.name ?? t("daily.results.skipped")}
            </Text>
            {year && (
              <Text fz={12} c={"dimmed"}>
                {year}
              </Text>
            )}
          </Stack>
        </Group>
        {feedback.gameId != null && (
          <Text fz={12} fw={600} c={color} className={"shrink-0"}>
            {t(labelKey)}
          </Text>
        )}
      </Group>
      {hasCommonTraits && (
        <Stack
          className={
            "gap-0.5 border-t border-[var(--mantine-color-default-border)] pt-2"
          }
        >
          {feedback.commonGenres.length > 0 && (
            <Text fz={12} c={"dimmed"}>
              <Text span inherit fw={600}>
                {t("daily.guess.commonGenres")}:
              </Text>{" "}
              {feedback.commonGenres.join(", ")}
            </Text>
          )}
          {feedback.commonPlatforms.length > 0 && (
            <Text fz={12} c={"dimmed"}>
              <Text span inherit fw={600}>
                {t("daily.guess.commonPlatforms")}:
              </Text>{" "}
              {feedback.commonPlatforms.join(", ")}
            </Text>
          )}
        </Stack>
      )}
    </Paper>
  );
};

export { DailyGuessRow };
