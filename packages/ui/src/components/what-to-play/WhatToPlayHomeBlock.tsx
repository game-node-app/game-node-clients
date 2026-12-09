import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useGames } from "#@/components/game/hooks/useGames";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import {
  WhatToPlayModal,
  type WhatToPlayInitialStep,
} from "#@/components/what-to-play/WhatToPlayModal";
import { usePickerDaily } from "#@/components/what-to-play/hooks/usePickerDaily";
import { PickerCover } from "#@/components/what-to-play/view/PickerCover";
import { PickerSuggestionCard } from "#@/components/what-to-play/view/PickerSuggestionCard";
import {
  formatTtbHours,
  joinPickerMeta,
} from "#@/components/what-to-play/view/pickerFormat";
import { cn } from "#@/util";
import { Button, Skeleton, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { PickerDailyItemDto, type Game } from "@repo/wrapper/server";
import { IconAdjustmentsHorizontal, IconDice5 } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useMemo, useState } from "react";

/** Skeleton slots match the three daily suggestions of the design. */
const SKELETON_SLOTS = [0, 1, 2];

/**
 * Home block "Not sure what to play?" (design H1): the three daily picks of the
 * user's backlog, replacing the old "based on your played games" carousel.
 *
 * Hidden when signed out, when the API fails, and when the library has fewer
 * than 5 planned games (the server then returns no items). Clicking a card or
 * one of the actions opens the picker modal on the matching step.
 */
const WhatToPlayHomeBlock = () => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const userId = useUserId();
  const dailyQuery = usePickerDaily(userId);
  const [initial, setInitial] = useState<WhatToPlayInitialStep | null>(null);

  const items = dailyQuery.data?.items;
  const plannedCount = dailyQuery.data?.plannedCount ?? 0;

  const gameIds = useMemo(
    () => (items ?? []).map((item) => item.gameId),
    [items],
  );
  const gamesQuery = useGames({
    gameIds: gameIds.length > 0 ? gameIds : undefined,
    relations: {
      cover: true,
    },
  });
  const gamesById = useMemo(
    () => new Map((gamesQuery.data ?? []).map((game) => [game.id, game])),
    [gamesQuery.data],
  );

  const getEyebrow = (item: PickerDailyItemDto) => {
    switch (item.kind) {
      case PickerDailyItemDto.kind.SHORT_SESSION:
        return t("whatToPlay.home.eyebrows.shortSession");
      case PickerDailyItemDto.kind.LONGEST_QUEUED:
        return t("whatToPlay.home.eyebrows.longestQueued");
      default:
        return t("whatToPlay.home.eyebrows.matchesYou");
    }
  };

  const getDescription = (item: PickerDailyItemDto) => {
    switch (item.kind) {
      case PickerDailyItemDto.kind.SHORT_SESSION: {
        const hours = formatTtbHours(item.ttbMainSeconds);
        if (hours != null && hours <= 3) {
          return t("whatToPlay.home.descriptions.shortAfternoon");
        }
        if (hours != null && hours <= 8) {
          return t("whatToPlay.home.descriptions.shortWeekend");
        }
        return t("whatToPlay.home.descriptions.shortTwoWeekends");
      }
      case PickerDailyItemDto.kind.LONGEST_QUEUED:
        return t("whatToPlay.home.descriptions.longestQueued", {
          year: dayjs(item.plannedAt).year(),
        });
      default:
        // `similarGameName`/`rating` are optional: the server may fill a kind
        // with another weighted pick when it has no candidate for that kind.
        if (item.similarGameName != null) {
          return item.rating != null
            ? t("whatToPlay.home.descriptions.matchesYou", {
                name: item.similarGameName,
                count: item.rating,
              })
            : t("whatToPlay.home.descriptions.matchesYouSimilar", {
                name: item.similarGameName,
              });
        }

        return t("whatToPlay.home.descriptions.matchesYouFallback");
    }
  };

  const getMeta = (item: PickerDailyItemDto) => {
    const hours = formatTtbHours(item.ttbMainSeconds);

    return joinPickerMeta([
      hours != null ? t("whatToPlay.meta.hours", { hours }) : null,
      item.platformAbbreviations.join(", "),
    ]);
  };

  const isLoading =
    dailyQuery.isLoading || ((items?.length ?? 0) > 0 && gamesQuery.isLoading);

  const cards = (items ?? []).flatMap((item) => {
    const game: Game | undefined = gamesById.get(item.gameId);
    if (game == undefined) {
      return [];
    }

    return [
      <PickerSuggestionCard
        key={item.gameId}
        eyebrow={getEyebrow(item)}
        eyebrowTone={
          item.kind === PickerDailyItemDto.kind.LONGEST_QUEUED
            ? "muted"
            : "brand"
        }
        title={game.name}
        description={getDescription(item)}
        meta={getMeta(item)}
        cover={<PickerCover variant={"suggestion"} game={game} />}
        onClick={() => setInitial({ step: "result", gameId: item.gameId })}
        className={onMobile ? undefined : "flex-1"}
      />,
    ];
  });

  if (!userId || dailyQuery.isError) {
    return null;
  }

  // The server returns no items when the library has fewer than 5 planned games.
  if (
    dailyQuery.data != null &&
    (dailyQuery.data.items.length === 0 || plannedCount < 5)
  ) {
    return null;
  }

  if (!isLoading && cards.length === 0) {
    return null;
  }

  return (
    <>
      <section
        aria-label={t("whatToPlay.home.title")}
        className={
          "flex w-full flex-col gap-5 rounded-2xl border border-solid border-line bg-paper-0 p-5"
        }
      >
        <div
          className={cn(
            "flex gap-4",
            onMobile
              ? "flex-col items-start"
              : "flex-row items-start justify-between",
          )}
        >
          <div className={"flex min-w-0 flex-1 flex-col gap-1"}>
            <Text
              component={"h2"}
              className={
                "text-[20px] font-medium leading-[1.2] text-foreground"
              }
            >
              {t("whatToPlay.home.title")}
            </Text>
            {dailyQuery.isLoading ? (
              <Skeleton h={20} w={280} />
            ) : (
              <Text
                component={"p"}
                className={"text-[14px] leading-[1.43] text-dimmed"}
              >
                {t("whatToPlay.home.subtitle", { count: plannedCount })}
              </Text>
            )}
          </div>
          <div className={"flex flex-wrap gap-2"}>
            <Button
              variant={"default"}
              leftSection={<IconAdjustmentsHorizontal size={16} aria-hidden />}
              onClick={() => setInitial({ step: "filters" })}
            >
              {t("whatToPlay.home.adjust")}
            </Button>
            <Button
              leftSection={<IconDice5 size={16} aria-hidden />}
              onClick={() => setInitial({ step: "draw" })}
            >
              {t("whatToPlay.home.drawNow")}
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "flex gap-4",
            onMobile ? "flex-col" : "flex-row items-stretch",
          )}
        >
          {isLoading
            ? SKELETON_SLOTS.map((slot) => (
                <Skeleton
                  key={slot}
                  className={cn(
                    "h-40 rounded-lg",
                    onMobile ? "w-full" : "flex-1",
                  )}
                />
              ))
            : cards}
        </div>

        <Text
          component={"p"}
          className={"text-[12px] leading-[1.33] text-dimmed-2"}
        >
          {t("whatToPlay.home.footnote")}
        </Text>
      </section>

      <WhatToPlayModal
        opened={initial != null}
        initial={initial ?? undefined}
        onClose={() => setInitial(null)}
      />
    </>
  );
};

export { WhatToPlayHomeBlock };
