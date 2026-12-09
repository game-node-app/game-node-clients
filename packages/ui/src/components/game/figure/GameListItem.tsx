import { GameFigureWithQuickAdd, GameHoverEditFigure } from "#@/components";
import { IGameFigureImageProps } from "#@/components/game/figure/GameFigureImage";
import { GameInfoPlatforms } from "#@/components/game/info/GameInfoPlatforms";
import { getGameGenres } from "#@/components/game/util/getGameGenres";
import { TGameOrSearchGame } from "#@/components/game/util/types";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Link } from "#@/util";
import { Box, Group, Stack, Text, Title } from "@mantine/core";
import { useI18nContext } from "@repo/locales";

export type GameListItemVariant = "default" | "compact";

interface IGameListFigureProps {
  game: TGameOrSearchGame;
  figureProps?: Omit<Partial<IGameFigureImageProps>, "game">;
  /**
   * `compact`: a thumbnail row (title, then date and genres on one line, the
   * platforms on the right edge), so a long result list scans quickly.
   */
  variant?: GameListItemVariant;
}

const GameListItem = ({
  game,
  figureProps,
  variant = "default",
}: IGameListFigureProps) => {
  const { language } = useI18nContext();
  const dtf = new Intl.DateTimeFormat(language, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  let name = game.name ?? "Unknown";
  const onMobile = useOnMobile();
  if (onMobile) {
    if (name.length > 30) {
      name = name.substring(0, 30) + "...";
    }
  }
  const genres = getGameGenres(game);
  const genreNames = genres?.join(", ");

  const Figure = onMobile ? GameFigureWithQuickAdd : GameHoverEditFigure;
  const figureImageProps = {
    styles: {
      root: {
        alignItems: "baseline !important",
        justifyContent: "start !important",
      },
    },
  };

  if (variant === "compact") {
    const releaseDate = game.firstReleaseDate
      ? dtf.format(new Date(game.firstReleaseDate))
      : undefined;
    const meta = [releaseDate, genreNames].filter(Boolean).join(" · ");

    return (
      <Group wrap={"nowrap"} gap={"md"} className={"w-full px-2 py-3"}>
        <Box className={"w-[60px] shrink-0"}>
          <Figure
            game={game}
            imageProps={figureImageProps}
            withHoverTitle={false}
            {...figureProps}
          />
        </Box>
        <Stack gap={6} className={"min-w-0 grow"}>
          <Link href={game.href ?? `/game/${game.id}`} className={"min-w-0"}>
            <Text fw={700} size={"md"} className={"truncate"}>
              {game.name ?? "Unknown"}
            </Text>
          </Link>
          {meta && (
            <Text size={"sm"} className={"truncate text-dimmed"}>
              {meta}
            </Text>
          )}
        </Stack>
        <GameInfoPlatforms
          gameId={game.id}
          justify={"end"}
          wrap={"nowrap"}
          className={"hidden shrink-0 sm:flex"}
          iconsProps={{
            w: 20,
          }}
          withNotAvailableText={false}
        />
      </Group>
    );
  }

  return (
    <Group
      justify={"center"}
      align={"start"}
      w={"100%"}
      h={"100%"}
      wrap={"nowrap"}
    >
      <Box className="h-auto w-2/5 lg:w-1/6">
        <Figure
          game={game}
          imageProps={{
            styles: {
              root: {
                alignItems: "baseline !important",
                justifyContent: "start !important",
              },
            },
          }}
          withHoverTitle={false}
          {...figureProps}
        />
      </Box>
      <Stack
        h={"100%"}
        className="w-2/4 ms-2 !grow"
        align={"start"}
        justify="start"
      >
        <Stack gap={"xs"}>
          <Link href={game.href ?? `/game/${game.id}`}>
            <Title size="h4" className="font-bold">
              {name}
            </Title>
          </Link>
          {game.firstReleaseDate && (
            <Text size="sm" className="text-dimmed">
              {dtf.format(new Date(game.firstReleaseDate))}
            </Text>
          )}
        </Stack>
        <GameInfoPlatforms
          gameId={game.id}
          justify={"start"}
          iconsProps={{
            w: 20,
          }}
          withNotAvailableText={false}
        />

        <Text size="sm" c={"dimmed"}>
          {genreNames}
        </Text>
      </Stack>
    </Group>
  );
};

export { GameListItem };
