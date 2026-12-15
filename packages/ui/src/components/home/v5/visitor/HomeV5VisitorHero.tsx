import { useTranslation } from "@repo/locales";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyToday } from "#@/components/daily/hooks/useDailyToday";
import { dailyLocalResults } from "#@/components/daily/util/toDailyLocalResult";
import { cn } from "#@/util";
import { V5_WIDE_LIMITS, useV5WideTier } from "../shared";
import { HomeV5DailyPlayable, type HomeV5Layout } from "./HomeV5DailyPlayable";
import { useSignUpHref } from "./useSignUpHref";
import { V5HeroAction } from "./V5HeroAction";
import { resolveVisitorDailyState, visitorToday } from "./visitorDailyState";
import {
  getVisitorCover,
  useVisitorHeroFocus,
  VISITOR_TRENDING_COVERS,
} from "./visitorHeroFocus";
import classes from "./visitor.module.css";

interface Props {
  layout: HomeV5Layout;
}

/**
 * Visitor hero of Home V5 ("Proposta de valor" + "Home v4 / Daily jogável
 * (visitante)"): the focused trending game's art behind the value proposition,
 * the "Em alta agora" cover strip that swaps that art, and the playable Daily
 * as the main action. After the visitor finishes today's Daily the title and
 * copy switch to the day 1 (hit/miss) message.
 */
export function HomeV5VisitorHero({ layout }: Props) {
  const { t } = useTranslation();
  const signUpHref = useSignUpHref();
  const mobile = layout === "mobile";
  const wideTier = useV5WideTier();
  const { games, active, backdrop, animate, onFocusGame } =
    useVisitorHeroFocus();
  const todayQuery = useDailyToday();
  const [local] = useDailyLocalResults();
  const today = todayQuery.data?.date ?? visitorToday();
  const state = resolveVisitorDailyState(dailyLocalResults(local), today);
  const variant = state.outcome;
  const day = Math.max(state.day, 1);

  const title =
    variant === "idle"
      ? t("home.v5.visitor.hero.title")
      : variant === "won"
        ? t("home.v5.visitor.hero.titleWon", { day })
        : t("home.v5.visitor.hero.titleLost", { day });
  const description =
    variant === "idle"
      ? mobile
        ? t("home.v5.visitor.hero.descriptionShort")
        : t("home.v5.visitor.hero.description")
      : mobile
        ? t("home.v5.visitor.hero.descriptionPlayedShort")
        : t("home.v5.visitor.hero.descriptionPlayed");

  // The clear call to action lives in the left column on web; on mobile it sits
  // under the Daily card, where the thumb reaches it. Once the visitor has
  // played the Daily (M2b) the card carries the actions and the button is gone.
  const showClearCta = variant === "idle";
  const clearCta = (
    <V5HeroAction
      variant={"clear"}
      href={signUpHref}
      absolute
      fullWidth={mobile}
    >
      {t("home.v5.visitor.hero.signUp")}
    </V5HeroAction>
  );

  const coverCount = mobile
    ? VISITOR_TRENDING_COVERS.mobile
    : V5_WIDE_LIMITS[wideTier].visitorCovers;
  const covers = games.slice(0, coverCount);

  const trending = active && (
    <div
      data-v5-visitor-trending
      className={cn(
        "flex flex-col items-start",
        mobile ? "w-full gap-2" : "gap-2.5",
      )}
    >
      <p
        className={cn(
          "m-0 w-full leading-[1.5] text-media/90",
          mobile ? "text-[15px] leading-[1.45]" : "text-[16px]",
        )}
      >
        {t("home.v5.visitor.hero.trendingLabel", { game: active.name })}
      </p>
      <div
        className={cn(
          "flex items-center overflow-hidden",
          mobile ? "gap-2" : "gap-2.5",
        )}
      >
        {covers.map((game) => {
          const focused = active.id === game.id;
          const cover = getVisitorCover(game);

          return (
            <button
              key={game.id}
              type={"button"}
              onMouseEnter={() => onFocusGame(game)}
              onFocus={() => onFocusGame(game)}
              onClick={() => onFocusGame(game)}
              aria-label={game.name}
              aria-pressed={focused}
              className={cn(
                "relative block shrink-0 cursor-pointer overflow-hidden rounded-lg border-solid p-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60",
                focused
                  ? "border-[1.5px] border-media/80"
                  : "border-0 border-transparent",
                focused
                  ? mobile
                    ? "h-[90px] w-[68px]"
                    : "h-[104px] w-[78px]"
                  : mobile
                    ? "h-[82px] w-[62px]"
                    : "h-[96px] w-[72px]",
              )}
            >
              <img
                src={cover.src}
                srcSet={cover.srcSet}
                sizes={mobile ? "68px" : "78px"}
                alt={""}
                loading={"lazy"}
                className={"absolute inset-0 size-full object-cover"}
              />
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section data-v5-visitor-hero data-state={variant} className={classes.hero}>
      <div className={classes.media} aria-hidden>
        {backdrop && (
          <div
            // Remount per art so the new one fades in when the focus changes.
            key={backdrop.src}
            className={classes.backdrop}
            data-animate={animate || undefined}
          >
            <img
              className={classes.backdropImage}
              data-v5-visitor-backdrop
              src={backdrop.src}
              srcSet={backdrop.srcSet}
              sizes={"100vw"}
              alt={""}
              fetchPriority={"high"}
            />
          </div>
        )}
      </div>

      <div
        className={cn(
          "relative w-full",
          mobile
            ? "flex flex-col gap-6"
            : // Beside each other only where the title keeps a readable width;
              // tablets stack the Daily under the text.
              "flex flex-col gap-8 pt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_560px] lg:items-center lg:gap-10 xl:grid-cols-[minmax(0,1fr)_640px] xl:gap-14",
        )}
      >
        <div
          className={cn(
            "flex flex-col items-start",
            mobile ? "w-full gap-2" : "min-w-0 gap-4",
          )}
        >
          <h1
            className={cn(
              "m-0 w-full text-balance font-extrabold text-media",
              mobile
                ? "text-[28px] leading-[1.16]"
                : "text-[48px] leading-[1.12]",
            )}
          >
            {title}
          </h1>
          <p
            className={cn(
              "m-0 w-full text-media/90",
              mobile
                ? "text-[15px] leading-[1.45]"
                : "text-[16px] leading-[1.5] 2xl:max-w-[70ch]",
            )}
          >
            {description}
          </p>
          {!mobile && showClearCta && <div className={"py-2"}>{clearCta}</div>}
          {trending}
        </div>

        <div className={cn("min-w-0", mobile && "w-full")}>
          <HomeV5DailyPlayable layout={layout} />
        </div>

        {mobile && showClearCta && <div className={"w-full"}>{clearCta}</div>}
      </div>
    </section>
  );
}
