import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyCardDto, DailyCardResultDto } from "@repo/wrapper/server";
import { useCardText } from "#@/components/daily/cards/useDailyCards";
import { UserAvatarGroup } from "#@/components/general/avatar/UserAvatarGroup";
import { cn } from "#@/util/cn";

interface Props {
  results: DailyCardResultDto[];
  playedCard: DailyCardDto | null;
}

/** Yesterday's best answers and who played them. */
const DailyCardResults = ({ results, playedCard }: Props) => {
  const { t } = useTranslation();
  const cardText = useCardText();

  return (
    <ol className={"m-0 flex list-none flex-col gap-2 p-0"}>
      {results.map((result, index) => (
        <li
          key={result.card.id}
          className={cn(
            "flex gap-3 rounded-[12px] border border-solid bg-paper-8 p-3",
            result.card.id === playedCard?.id
              ? "border-brand-5"
              : "border-line",
          )}
        >
          <Text component={"span"} fw={700} c={"var(--gn-text-subtle)"}>
            {index + 1}
          </Text>
          <div className={"flex min-w-0 flex-1 flex-col gap-1.5"}>
            <Text component={"span"} fw={600}>
              {cardText(result.card)}
            </Text>
            <Text component={"span"} fz={12} c={"dimmed"}>
              {t("daily.cards.stats", {
                wins: result.wins,
                duels: result.duels,
                players: result.players,
              })}
            </Text>
            <div className={"flex flex-wrap gap-3"}>
              {result.userIds.map((userId) => (
                <UserAvatarGroup
                  key={userId}
                  userId={userId}
                  avatarProps={{ size: 24 }}
                  textProps={{ fz: 13 }}
                />
              ))}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
};

export { DailyCardResults };
