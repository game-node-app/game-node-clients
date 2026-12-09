import { TGameOrSearchGame } from "#@/components";
import { GameGridItem } from "#@/components/game/figure/GameGridItem";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Carousel, CarouselProps } from "@mantine/carousel";
import { Flex, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";

interface IGameInfoCarouselProps extends CarouselProps {
  isLoading: boolean;
  isError: boolean;
  games: TGameOrSearchGame[] | undefined;
}

const buildGamesFigures = (games: TGameOrSearchGame[] | undefined) => {
  if (games == undefined || games.length === 0) return null;

  return games.map((game, index) => {
    if (index < 40) {
      return (
        <Carousel.Slide key={`${index}-${game.id}`} className={"w-full h-full"}>
          <GameGridItem
            game={game}
            figureProps={{
              withHoverTitle: true,
              // Slides take 65% of the width on phones.
              imageSize: ImageSize.COVER_BIG_2X,
            }}
          />
        </Carousel.Slide>
      );
    }
    return null;
  });
};

const GameInfoCarousel = ({
  games,
  isLoading,
  isError,
  ...others
}: IGameInfoCarouselProps) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();

  const buildErrorView = () => {
    return (
      <Flex>
        <Text>{t("game.messages.noEntry")}</Text>
      </Flex>
    );
  };

  if (isError) {
    return buildErrorView();
  }

  if ((!isLoading && games == undefined) || games?.length === 0) {
    return buildErrorView();
  }

  return (
    <Carousel
      slideSize={{
        base: "65%",
        lg: "15%",
        "2xl": "12.5%",
        "3xl": "10%",
      }}
      height={"fit-content"}
      slideGap={{
        base: "xs",
        lg: "md",
      }}
      emblaOptions={{
        dragFree: true,
        align: "start",
      }}
      withControls={!onMobile}
      {...others}
    >
      {isLoading ? <CenteredLoading /> : buildGamesFigures(games)}
    </Carousel>
  );
};

export { GameInfoCarousel };
