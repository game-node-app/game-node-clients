import { useMemo, useState } from "react";
import { useTranslation } from "@repo/locales";
import { PickerDailyItemDto, type Game } from "@repo/wrapper/server";
import { IconAdjustmentsHorizontal, IconSparkles } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useGames } from "#@/components/game/hooks/useGames";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import {
  WhatToPlayModal,
  type WhatToPlayInitialStep,
} from "#@/components/what-to-play/WhatToPlayModal";
import { usePickerDaily } from "#@/components/what-to-play/hooks/usePickerDaily";
import {
  formatTtbHours,
  joinPickerMeta,
} from "#@/components/what-to-play/view/pickerFormat";
import { cn } from "#@/util";
import type { V5Layout } from "../shared";

export interface HomeV5WhatToPlayProps {
  layout: V5Layout;
}

interface SuggestionCoverProps {
  game: Game;
  layout: V5Layout;
}

function SuggestionCover({ game, layout }: SuggestionCoverProps) {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return (
    <img
      src={src ?? GAME_COVER_PLACEHOLDER}
      onError={onError}
      alt={""}
      loading={"lazy"}
      decoding={"async"}
      className={cn(
        "shrink-0 rounded-sm object-cover",
        layout === "web" ? "h-[88px] w-[66px]" : "h-[62px] w-[46px]",
      )}
    />
  );
}

interface SuggestionTileProps {
  game: Game;
  reason: string;
  meta?: string;
  layout: V5Layout;
  onClick: () => void;
}

function SuggestionTile({
  game,
  reason,
  meta,
  layout,
  onClick,
}: SuggestionTileProps) {
  const { t } = useTranslation();
  const mobile = layout === "mobile";
  const reasonText =
    mobile && meta
      ? t("home.v5.main.whatToPlay.mobileReason", { reason, meta })
      : reason;

  return (
    <button
      type={"button"}
      onClick={onClick}
      data-slot="home-v5-what-to-play-tile"
      className={cn(
        "flex min-w-0 cursor-pointer items-start gap-3 overflow-hidden border-0 text-left",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        mobile
          ? "w-full rounded-lg bg-transparent p-0"
          : "w-full rounded-lg bg-transparent p-2 transition-colors hover:bg-paper-4",
      )}
    >
      <SuggestionCover game={game} layout={layout} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px] leading-[1.42]">
        <span className="truncate text-[14px] font-semibold text-foreground">
          {game.name}
        </span>
        <span className="line-clamp-2 text-[12px] text-subtle">
          {reasonText}
        </span>
        {!mobile && meta && (
          <span className="truncate text-[12px] text-subtle">{meta}</span>
        )}
      </span>
    </button>
  );
}

/**
 * "Sem ideia do que jogar?" (W1/W2/W3 main column; M1 section 4). Three daily
 * picks on web (one on mobile) from the signed-in user's backlog, with the
 * adjust and draw actions opening the existing `WhatToPlayModal`.
 *
 * Hidden when signed out, when the API fails, and when there are no items
 * (the server only suggests with 5+ planned games).
 */
export function HomeV5WhatToPlay({ layout }: HomeV5WhatToPlayProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const dailyQuery = usePickerDaily(userId);
  const [initial, setInitial] = useState<WhatToPlayInitialStep | null>(null);

  const mobile = layout === "mobile";
  const items = dailyQuery.data?.items;
  const plannedCount = dailyQuery.data?.plannedCount ?? 0;

  const gameIds = useMemo(
    () => (items ?? []).map((item) => item.gameId),
    [items],
  );
  const gamesQuery = useGames({ gameIds, relations: { cover: true } }, false);
  const gamesById = useMemo(
    () => new Map((gamesQuery.data ?? []).map((game) => [game.id, game])),
    [gamesQuery.data],
  );

  if (!userId || dailyQuery.isError || gamesQuery.isError) {
    return null;
  }

  if (
    dailyQuery.data == null ||
    items == null ||
    items.length === 0 ||
    plannedCount < 5
  ) {
    return null;
  }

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

  const tiles = items
    .flatMap((item) => {
      const game = gamesById.get(item.gameId);
      if (!game) return [];

      return [
        {
          item,
          game,
          reason: `${getEyebrow(item)} · ${getDescription(item)}`,
          meta: getMeta(item),
        },
      ];
    })
    .slice(0, mobile ? 1 : 3);

  if (tiles.length === 0) {
    return null;
  }

  return (
    <>
      <section
        aria-label={t("whatToPlay.home.title")}
        data-slot="home-v5-what-to-play"
        className={cn(
          "flex w-full flex-col overflow-hidden border border-solid border-line bg-paper-1",
          mobile
            ? "gap-3 rounded-2xl p-4"
            : "gap-4 rounded-xl p-5 2xl:flex-row 2xl:items-center 2xl:gap-5",
        )}
      >
        <div
          className={cn(
            "flex w-full overflow-hidden",
            mobile
              ? "flex-col items-start"
              : "items-center justify-between gap-3 2xl:w-[320px] 2xl:shrink-0 2xl:flex-col 2xl:items-start 2xl:justify-center",
          )}
        >
          <div className="flex min-w-0 flex-col gap-[3px] leading-[1.42]">
            <p
              className={cn(
                "m-0 text-foreground",
                mobile
                  ? "text-[15px] font-semibold"
                  : "text-[17px] font-medium",
              )}
            >
              {t("whatToPlay.home.title")}
            </p>
            {!mobile && (
              <p className="m-0 text-[13px] text-subtle">
                {t("home.v5.main.whatToPlay.subtitle", {
                  count: plannedCount,
                })}
              </p>
            )}
          </div>
          {!mobile && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type={"button"}
                onClick={() => setInitial({ step: "filters" })}
                className={
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-foreground/[0.12] px-3 py-[7px] text-[13px] font-medium leading-[1.42] whitespace-nowrap text-foreground transition-colors hover:bg-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                }
              >
                <IconAdjustmentsHorizontal size={14} aria-hidden />
                {t("home.v5.main.whatToPlay.adjust")}
              </button>
              <button
                type={"button"}
                onClick={() => setInitial({ step: "draw" })}
                className={
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-brand-5/15 px-3 py-[7px] text-[13px] font-semibold leading-[1.42] whitespace-nowrap text-brand-4 transition-colors hover:bg-brand-5/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                }
              >
                <IconSparkles size={14} aria-hidden />
                {t("whatToPlay.home.drawNow")}
              </button>
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex overflow-hidden",
            mobile
              ? "w-full flex-col"
              : "-mx-2 w-auto items-stretch 2xl:min-w-0 2xl:flex-1",
          )}
        >
          {tiles.map(({ game, reason, meta }) => (
            // Columns split by a rule, not boxed: the section is already a card.
            <div
              key={game.id}
              className={cn(
                "flex min-w-0",
                !mobile &&
                  "flex-1 border-0 border-l border-solid border-line px-2 first:border-l-0 first:pl-0 last:pr-0",
              )}
            >
              <SuggestionTile
                game={game}
                reason={reason}
                meta={meta}
                layout={layout}
                onClick={() => setInitial({ step: "result", gameId: game.id })}
              />
            </div>
          ))}
        </div>

        {mobile && (
          <button
            type={"button"}
            onClick={() => setInitial({ step: "draw" })}
            className={
              "flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border-0 bg-foreground/[0.12] px-4 text-[13px] font-semibold leading-[1.42] text-foreground transition-colors hover:bg-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            <IconSparkles size={15} aria-hidden />
            {t("home.v5.main.whatToPlay.drawMobile")}
          </button>
        )}
      </section>

      <WhatToPlayModal
        opened={initial != null}
        initial={initial ?? undefined}
        onClose={() => setInitial(null)}
      />
    </>
  );
}
