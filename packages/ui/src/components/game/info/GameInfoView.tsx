import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { GameInfoActions } from "#@/components/game/info/GameInfoActions";
import { GameStarRating } from "#@/components/game/info/layout/GameStarRating";
import { useGame } from "#@/components/game/hooks/useGame";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { Game, GameRepositoryFindOneDto } from "@repo/wrapper/server";
import { IconStarFilled } from "@tabler/icons-react";

export const DEFAULT_GAME_INFO_VIEW_DTO: GameRepositoryFindOneDto = {
  relations: {
    cover: true,
    genres: true,
    themes: true,
    gameModes: true,
    artworks: true,
    screenshots: true,
    platforms: true,
    involvedCompanies: {
      company: true,
    },
  },
};

export interface GameInfoViewProps {
  id: number;
}

/** "Arkane Studios · 2016": the first developer and the release year. */
function getGameCredit(game: Game): string | null {
  const developer = game.involvedCompanies?.find(
    (involved) => involved.developer,
  )?.company?.name;

  const releaseDate = game.firstReleaseDate
    ? new Date(game.firstReleaseDate)
    : undefined;
  const year =
    releaseDate && !Number.isNaN(releaseDate.getTime())
      ? String(releaseDate.getUTCFullYear())
      : undefined;

  const parts = [developer, year].filter((part): part is string => !!part);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function formatCount(value: number, locale: string) {
  return new Intl.NumberFormat(locale).format(value);
}

function formatAverage(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Hero backdrop: the game's artwork (screenshot fallback) behind the vertical
 * and lateral scrims, using the theme media pair so it stays readable in the
 * dark and light themes.
 */
function GameInfoHeroBackdrop({ game }: { game: Game }) {
  const artwork = getGameArtUrl(game, ImageSize.FULL_HD);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {artwork && (
        <img
          src={artwork}
          alt={""}
          fetchPriority={"high"}
          className="absolute inset-x-0 top-0 h-[300px] w-full object-cover lg:inset-0 lg:h-full"
        />
      )}
      {/* Vertical scrim: fades into the page background at the bottom. */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-[300px]",
          "bg-gradient-to-b from-[color-mix(in_srgb,var(--gn-media-scrim)_55%,transparent)] via-[color-mix(in_srgb,var(--gn-media-scrim)_10%,transparent)] via-35% to-paper-7",
          "lg:inset-0 lg:h-full",
          "lg:from-[color-mix(in_srgb,var(--gn-media-scrim)_25%,transparent)] lg:via-[color-mix(in_srgb,var(--gn-media-scrim)_60%,transparent)] lg:via-45% lg:to-paper-0 lg:to-75%",
        )}
      />
      {/* Lateral scrim of the desktop panel, where the cover text sits. */}
      <div className="absolute inset-0 hidden bg-gradient-to-r from-[var(--gn-media-content-scrim)] via-transparent via-40% to-transparent to-60% lg:block" />
    </div>
  );
}

function GameInfoHeroScore({ game }: { game: Game }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const score = useReviewsScore(game.id).data;
  const total = score?.distribution?.total ?? 0;

  if (!score || total <= 0 || score.median == null) {
    return null;
  }

  return (
    <div
      className="flex shrink-0 flex-col items-end gap-1.5"
      data-slot="game-hero-score"
    >
      <span className="text-[48px] leading-none font-bold text-media">
        {formatAverage(score.median, locale)}
      </span>
      <GameStarRating value={score.median} size={18} />
      <span className="text-[12px] text-media-muted">
        {t("game.page.hero.ratingCount", {
          count: formatCount(total, locale),
        })}
      </span>
    </div>
  );
}

/**
 * Game page hero: artwork backdrop, cover, credit line, title and genres, the
 * library actions and the average score. Full-bleed on mobile — the page breaks
 * it out of the shell gutter and the transparent app header draws over it — and
 * a 1144 × 440 rounded panel from `lg` up.
 */
function GameInfoHero({ game }: { game: Game }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const { src: coverSrc, onError: onCoverError } = useGameCoverImage(
    game,
    ImageSize.COVER_BIG_2X,
  );
  const score = useReviewsScore(game.id).data;
  const total = score?.distribution?.total ?? 0;
  const hasScore = !!score && total > 0 && score.median != null;
  const credit = getGameCredit(game);
  const genres = (game.genres ?? [])
    .filter((genre) => !!genre.name)
    .slice(0, 3);

  return (
    <section
      className={cn(
        "media-ink relative isolate w-full overflow-clip bg-paper-7 lg:bg-paper-0",
        "lg:min-h-[440px] lg:rounded-2xl",
      )}
      data-slot="game-info-hero"
    >
      <GameInfoHeroBackdrop game={game} />

      <div
        className={cn(
          "relative grid grid-cols-[112px_minmax(0,1fr)] items-start gap-x-4 gap-y-4",
          "px-4 pb-4 pt-[190px]",
          "lg:min-h-[440px] lg:grid-cols-[198px_minmax(0,1fr)_auto] lg:grid-rows-[1fr_auto] lg:items-end lg:gap-8 lg:p-8",
        )}
      >
        {/* Cover */}
        <div className="col-start-1 row-start-1 lg:row-span-2">
          <img
            src={coverSrc ?? GAME_COVER_PLACEHOLDER}
            alt={game.name ?? ""}
            fetchPriority={"high"}
            className={cn(
              "block h-[150px] w-[112px] rounded-lg border border-solid border-media/12 object-cover shadow-xl",
              "lg:h-[264px] lg:w-[198px]",
            )}
            onError={onCoverError}
            data-slot="game-hero-cover"
          />
        </div>

        {/* Credit, title, theming */}
        <div className="col-start-2 row-start-1 flex min-w-0 flex-col gap-1 pt-[60px] lg:row-start-1 lg:gap-1.5 lg:pt-0">
          {credit && (
            <p className="text-[12px] leading-[14px] font-medium text-media-muted lg:text-[14px] lg:leading-4">
              {credit}
            </p>
          )}
          <h1 className="text-[28px] leading-8 font-bold break-words text-media lg:text-[56px] lg:leading-[64px]">
            {game.name}
          </h1>

          {/* Mobile rating line */}
          {hasScore && (
            <div className="mt-1 flex items-center gap-1.5 lg:hidden">
              <IconStarFilled
                size={13}
                aria-hidden
                className="shrink-0 text-brand"
              />
              <span className="text-[14px] font-semibold text-media">
                {formatAverage(score.median, locale)}
              </span>
              <span className="text-[12px] text-media-muted">
                {t("game.page.hero.ratingCountShort", {
                  count: formatCount(total, locale),
                })}
              </span>
            </div>
          )}

          {genres.length > 0 && (
            <ul className="mt-2 hidden max-w-full flex-wrap gap-2 lg:mt-1.5 lg:flex">
              {genres.map((genre) => (
                <li
                  key={genre.id}
                  className="inline-flex h-8 items-center rounded-sm bg-nav-raised px-6 text-[14px] font-medium text-foreground"
                >
                  {genre.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Actions: full width below the cover row on mobile, next to the
            cover on desktop. */}
        <div className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-2 lg:mb-4">
          <GameInfoActions game={game} variant="hero" />
        </div>

        {/* Desktop score */}
        <div className="hidden lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:mb-[13px] lg:flex lg:justify-end lg:self-end">
          <GameInfoHeroScore game={game} />
        </div>
      </div>
    </section>
  );
}

const GameInfoView = ({ id }: GameInfoViewProps) => {
  const gameQuery = useGame(id, DEFAULT_GAME_INFO_VIEW_DTO);
  const game = gameQuery.data;

  if (!game) {
    return <CenteredLoading />;
  }

  return <GameInfoHero game={game} />;
};

export { GameInfoView };
