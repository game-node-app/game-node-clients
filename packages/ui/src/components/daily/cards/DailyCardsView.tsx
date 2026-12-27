import { Fragment, useState } from "react";
import {
  Button,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DailyCardsResponseDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { DailyCardButton } from "#@/components/daily/cards/DailyCardButton";
import { DailyCardPrompt } from "#@/components/daily/cards/DailyCardPrompt";
import { DailyCardResults } from "#@/components/daily/cards/DailyCardResults";
import {
  useCardText,
  useDailyCards,
  useDailyCardsActions,
} from "#@/components/daily/cards/useDailyCards";
import { DailyRankingSignInCard } from "#@/components/daily/ranking/DailyRankingSignInCard";
import { DailyBackToHubButton } from "#@/components/daily/view/DailyBackToHubButton";
import { DailyCountdown } from "#@/components/daily/view/DailyCountdown";
import { DailyErrorState } from "#@/components/daily/view/DailyErrorState";
import { cn } from "#@/util/cn";

type Actions = ReturnType<typeof useDailyCardsActions>;

const Today = ({
  data,
  play,
  onJudge,
}: {
  data: DailyCardsResponseDto;
  play: Actions["play"];
  /** Present while yesterday's round still has duels to vote on. */
  onJudge?: () => void;
}) => {
  const { t } = useTranslation();
  const cardText = useCardText();
  const userId = useUserId();
  const [selectedId, setSelectedId] = useState<number>();
  const played = data.playedCard;
  const selected = data.hand.find((card) => card.id === selectedId);
  const answer = played ?? selected;

  return (
    <section className={"flex flex-col gap-3"}>
      <div className={"flex flex-wrap items-center justify-between gap-2"}>
        <Text component={"h2"} fz={18} fw={700} className={"m-0"}>
          {t("daily.cards.today")}
        </Text>
        <DailyCountdown nextResetAt={data.nextResetAt} />
      </div>
      <DailyCardPrompt
        prompt={cardText(data.prompt)}
        answer={answer && cardText(answer)}
        gameId={data.prompt.gameId}
      />
      {!userId ? (
        <DailyRankingSignInCard
          redirectTo={"/daily/cards"}
          title={t("daily.cards.signInTitle")}
          description={t("daily.cards.signInDescription")}
        />
      ) : played ? (
        <>
          <Text fz={14} c={"dimmed"} ta={"center"}>
            {t("daily.cards.played")}
          </Text>
          {onJudge && (
            <Button
              size={"md"}
              radius={10}
              className={"w-full sm:w-72 sm:self-center"}
              onClick={onJudge}
            >
              {t("daily.cards.judge")}
            </Button>
          )}
        </>
      ) : (
        <>
          <Text fz={14} c={"dimmed"} ta={"center"}>
            {t("daily.cards.choose")}
          </Text>
          <div
            className={
              "flex flex-wrap justify-center gap-2.5 py-1 sm:gap-3 sm:py-3"
            }
          >
            {data.hand.map((card) => (
              <DailyCardButton
                key={card.id}
                selected={card.id === selectedId}
                aria-pressed={card.id === selectedId}
                onClick={() => setSelectedId(card.id)}
              >
                {cardText(card)}
              </DailyCardButton>
            ))}
          </div>
          {/* Phones: shows once a card is picked, stuck above the tab bar, so
              nothing covers the hand before that. */}
          <div
            className={cn(
              "sticky bottom-24 z-10 flex justify-center sm:static",
              !selected && "max-sm:hidden",
            )}
          >
            <Button
              size={"md"}
              radius={10}
              className={"w-full shadow-xl sm:w-72"}
              disabled={!selected}
              loading={play.isPending}
              onClick={() => selected && play.mutate(selected.id)}
            >
              {t("daily.cards.play")}
            </Button>
          </div>
        </>
      )}
    </section>
  );
};

const Yesterday = ({
  data,
  vote,
}: {
  data: DailyCardsResponseDto["yesterday"];
  vote: Actions["vote"];
}) => {
  const { t } = useTranslation();
  const cardText = useCardText();
  const { pair, results, playedCard } = data;

  return (
    <section className={"flex flex-col gap-3"}>
      <div className={"flex flex-wrap items-center justify-between gap-2"}>
        <Text component={"h2"} fz={18} fw={700} className={"m-0"}>
          {t("daily.cards.yesterday")}
        </Text>
        {pair && (
          <Text fz={13} c={"dimmed"} aria-live={"polite"}>
            {t("daily.cards.votesLeft", { votes: data.votesLeft })}
          </Text>
        )}
      </div>
      <DailyCardPrompt
        prompt={cardText(data.prompt)}
        gameId={data.prompt.gameId}
      />
      {pair ? (
        <>
          <Text fz={14} c={"dimmed"}>
            {t("daily.cards.pick")}
          </Text>
          <div
            className={
              "flex flex-col items-center gap-2 py-1 sm:flex-row sm:justify-center sm:gap-5 sm:py-3"
            }
          >
            {pair.map((card, index) => (
              <Fragment key={card.id}>
                {index > 0 && (
                  <span className={"text-sm font-bold uppercase text-muted"}>
                    {t("daily.cards.or")}
                  </span>
                )}
                <DailyCardButton
                  disabled={vote.isPending}
                  onClick={() =>
                    vote.mutate({
                      winnerId: card.id,
                      loserId: pair[1 - index].id,
                    })
                  }
                >
                  {cardText(card)}
                </DailyCardButton>
              </Fragment>
            ))}
          </div>
        </>
      ) : results?.length ? (
        <DailyCardResults results={results} playedCard={playedCard} />
      ) : (
        <Text fz={14} c={"dimmed"}>
          {t("daily.cards.nobody")}
        </Text>
      )}
    </section>
  );
};

const DailyCardsView = () => {
  const { t } = useTranslation();
  const query = useDailyCards();
  const { play, vote } = useDailyCardsActions();
  const [tab, setTab] = useState<"today" | "yesterday">("today");

  const body = (() => {
    if (query.data) {
      const { yesterday } = query.data;
      // Two separate chores; one at a time keeps each on a single screen.
      return (
        <>
          <SegmentedControl
            fullWidth
            className={"mx-auto w-full max-w-[420px]"}
            value={tab}
            onChange={(value) => setTab(value as typeof tab)}
            data={[
              { value: "today", label: t("daily.cards.tabs.today") },
              {
                value: "yesterday",
                label: yesterday.pair
                  ? t("daily.cards.tabs.judge", { votes: yesterday.votesLeft })
                  : t("daily.cards.tabs.yesterday"),
              },
            ]}
          />
          {tab === "today" ? (
            <Today
              key={query.data.date}
              data={query.data}
              play={play}
              onJudge={yesterday.pair ? () => setTab("yesterday") : undefined}
            />
          ) : (
            <Yesterday data={yesterday} vote={vote} />
          )}
          <DailyBackToHubButton />
        </>
      );
    }
    if (query.isError) {
      return (
        <DailyErrorState
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
          backHref={"/daily"}
          backLabel={t("daily.result.backToHub")}
        />
      );
    }
    return <Skeleton h={420} radius={14} />;
  })();

  return (
    <Stack className={"mx-auto mb-8 w-full max-w-[1100px] gap-6 pt-2 sm:pt-6"}>
      <Title order={1} fz={{ base: 26, sm: 34 }}>
        {t("daily.cards.title")}
      </Title>
      {body}
    </Stack>
  );
};

export { DailyCardsView };
