import { useTranslation } from "@repo/locales";
import { DuelHistoryList } from "#@/components/daily/duel/DuelHistory";
import {
  gameDuelPath,
  useGameDuelHistory,
} from "#@/components/daily/duel/useGameDuel";

/** The viewer's past game duels. */
const GameDuelHistory = () => {
  const { t } = useTranslation();
  const items = useGameDuelHistory().data;

  return (
    <DuelHistoryList
      items={items?.map((item) => ({
        ...item,
        href: gameDuelPath(item.id),
        label: t(`daily.modes.${item.mode}.name`),
        score: item.solved,
        opponentScore: item.opponentSolved,
      }))}
    />
  );
};

export { GameDuelHistory };
