import { Skeleton, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { Game } from "@repo/wrapper/server";
import { IconPlus } from "@tabler/icons-react";
import { CollectionEntryVisibilityBadge } from "#@/components/collection/collection-entry/visibility/CollectionEntryVisibilityBadge";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useGameCoverImage } from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { useSettingsModalState } from "#@/components/settings/hooks/useSettingsModalState";
import { Link } from "#@/util";
import classes from "./XboxProfileView.module.css";

export interface XboxProfileFavoritesProps {
  games: Game[];
  isLoading: boolean;
  isOwner: boolean;
  selectedId: number | undefined;
  /** The owner's own entry visibility per game, drawn on the tile. */
  visibilities?: Map<number, LibraryVisibilityLevel | undefined>;
  onSelect: (gameId: number) => void;
}

const TileCover = ({ game }: { game: Game }) => {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return <img src={src} onError={onError} alt={""} loading={"lazy"} />;
};

/**
 * The favorite games as the console's tile row: picking a tile puts that game
 * on the stage, and its title below links to the game page.
 */
const XboxProfileFavorites = ({
  games,
  isLoading,
  isOwner,
  selectedId,
  visibilities,
  onSelect,
}: XboxProfileFavoritesProps) => {
  const { t } = useTranslation();
  const settings = useSettingsModalState();
  const selected = games.find((game) => game.id === selectedId);

  return (
    <section
      className={classes.favorites}
      aria-label={t("profile.overview.favorites")}
    >
      <div className={classes.favoritesHead}>
        <h2 className={classes.favoritesTitle}>
          {t("profile.overview.favorites")}
        </h2>
        {selected && (
          <Link href={`/game/${selected.id}`} className={classes.selectedName}>
            {selected.name}
          </Link>
        )}
        {isOwner && (
          <UnstyledButton
            className={classes.editFavorites}
            onClick={() => settings.open("profile", "favorites")}
          >
            {t("profile.overview.editFavorites")}
          </UnstyledButton>
        )}
      </div>

      {isLoading ? (
        <div className={classes.tiles}>
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className={classes.tile} />
          ))}
        </div>
      ) : games.length > 0 ? (
        <div className={classes.tiles}>
          {games.map((game) => {
            const visibility = visibilities?.get(game.id);
            return (
              <UnstyledButton
                key={game.id}
                className={classes.tile}
                aria-label={game.name}
                aria-pressed={game.id === selectedId}
                onClick={() => onSelect(game.id)}
              >
                <TileCover game={game} />
                {visibility && (
                  <CollectionEntryVisibilityBadge
                    visibility={visibility}
                    className={"absolute start-1.5 top-1.5 pointer-events-none"}
                  />
                )}
              </UnstyledButton>
            );
          })}
        </div>
      ) : isOwner ? (
        <UnstyledButton
          className={classes.addFavorite}
          onClick={() => settings.open("profile", "favorites")}
        >
          <IconPlus size={18} aria-hidden />
          {t("settings.profile.favorites.add")}
        </UnstyledButton>
      ) : (
        <p className={classes.empty}>
          {t("profile.messages.noFavoriteGames")}
        </p>
      )}
    </section>
  );
};

export { XboxProfileFavorites };
