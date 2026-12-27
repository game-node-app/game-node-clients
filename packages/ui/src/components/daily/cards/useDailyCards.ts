import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import { type DailyCardDto, DailyCardsService } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { createErrorNotification } from "#@/util/createErrorNotification";

export const useDailyCards = () => {
  const userId = useUserId();
  return useQuery({
    queryKey: ["daily", "cards", userId ?? null],
    queryFn: () => DailyCardsService.dailyCardsControllerFindTodayV1(),
  });
};

/** Play and vote both answer with the fresh screen, so it replaces the cache. */
export const useDailyCardsActions = () => {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const queryKey = ["daily", "cards", userId ?? null];
  const options = {
    onSuccess: (data: unknown) => queryClient.setQueryData(queryKey, data),
    onError: (error: Error) => {
      createErrorNotification(error);
      return queryClient.invalidateQueries({ queryKey });
    },
  };
  const play = useMutation({
    mutationFn: (cardId: number) =>
      DailyCardsService.dailyCardsControllerPlayV1({ cardId }),
    ...options,
  });
  const vote = useMutation({
    mutationFn: (duel: { winnerId: number; loserId: number }) =>
      DailyCardsService.dailyCardsControllerVoteV1(duel),
    ...options,
  });
  return { play, vote };
};

/** Card content comes in both languages; pick the one on screen. */
export const useCardText = () => {
  const { i18n } = useTranslation();
  const isPortuguese = (i18n.resolvedLanguage || i18n.language)?.startsWith(
    "pt",
  );
  return (card: DailyCardDto) => (isPortuguese ? card.pt : card.en);
};
