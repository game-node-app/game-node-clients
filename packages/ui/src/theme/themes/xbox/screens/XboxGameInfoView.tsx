import { Title, Text } from "@mantine/core";
import { IconStarFilled } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useGame } from "#@/components/game/hooks/useGame";
import { GameFigureImage } from "#@/components/game/figure/GameFigureImage";
import { GameInfoActions } from "#@/components/game/info/GameInfoActions";
import {
  DEFAULT_GAME_INFO_VIEW_DTO,
  type GameInfoViewProps,
} from "#@/components/game/info/GameInfoView";
import { GameInfoPlatforms } from "#@/components/game/info/GameInfoPlatforms";
import { getLocalizedFirstReleaseDate } from "#@/components/game/util/getLocalizedFirstReleaseDate";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useReviewsScore } from "#@/components/review/hooks/useReviewsScore";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import classes from "./XboxGameInfoView.module.css";
import { PageSkeleton } from "#@/components/general/PageSkeleton";
import { Link } from "#@/util";

// platform logos sized for the hero's meta line
const HERO_ICON_PROPS = { w: 26 };

/**
 * Xbox store-style game hero: the game's art (or its cover) behind cover, title,
 * meta, tags and the shared library actions. Summary, screenshots, time to beat,
 * details and rating belong to the page's overview tab, right below.
 *
 * It reads through `DEFAULT_GAME_INFO_VIEW_DTO` so the web game page's SSR
 * prefetch hydrates this screen too.
 */
const XboxGameInfoView = ({ id }: GameInfoViewProps) => {
  const { t, i18n } = useTranslation();
  const gameQuery = useGame(id, DEFAULT_GAME_INFO_VIEW_DTO);
  const game = gameQuery.data;
  const score = useReviewsScore(id).data?.median;
  if (!game) {
    return <PageSkeleton />;
  }

  const backdrop =
    getGameArtUrl(game, ImageSize.FULL_HD) ??
    getSizedImageUrl(getCoverUrl(game), ImageSize.COVER_BIG_2X);

  const releaseDate = getLocalizedFirstReleaseDate(
    game.firstReleaseDate,
    i18n.language,
  );
  const tags = (
    [
      ["genres", game.genres],
      ["themes", game.themes],
      ["gameModes", game.gameModes],
    ] as const
  ).flatMap(([category, items]) =>
    (items ?? []).map((item) => ({ category, id: item.id, name: item.name })),
  );

  return (
    <article className={classes.view} data-xbox-game-view>
      <section
        className={classes.hero}
        data-has-art={backdrop ? "true" : "false"}
      >
        {backdrop && (
          <div
            className={classes.heroArt}
            style={{ backgroundImage: `url(${backdrop})` }}
            data-xbox-game-art
            aria-hidden
          />
        )}
        <div className={classes.heroCover}>
          <GameFigureImage game={game} imageSize={ImageSize.COVER_BIG_2X} />
        </div>
        <div className={classes.heroInfo}>
          <Title order={1} className={classes.title}>
            {game.name}
          </Title>
          <div className={classes.heroMeta}>
            {releaseDate && <Text>{releaseDate}</Text>}
            {score ? (
              <Text className={classes.heroScore}>
                <IconStarFilled size={14} aria-hidden />
                {score.toFixed(1)}
              </Text>
            ) : null}
            <GameInfoPlatforms
              gameId={game.id}
              className={classes.heroPlatforms}
              withNotAvailableText={false}
              iconsProps={HERO_ICON_PROPS}
            />
          </div>
          {tags.length > 0 && (
            <ul className={classes.tags}>
              {tags.map((tag) => (
                <li key={`${tag.category}-${tag.id}`}>
                  <Link
                    href={`/explore/games?${tag.category}=${tag.id}`}
                    className={classes.tag}
                  >
                    {tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className={classes.heroActions}>
            <GameInfoActions game={game} />
          </div>
        </div>
      </section>

    </article>
  );
};

export { XboxGameInfoView };
