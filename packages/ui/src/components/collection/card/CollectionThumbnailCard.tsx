import {
  ImageSize,
  useCollection,
  useCollectionEntriesForCollectionId,
  useGames,
} from "#@/components";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { buildPresenterComponent } from "#@/context";
import { Link } from "#@/util";
import { Carousel } from "@mantine/carousel";
import { Card, Image, Stack, Text, Title } from "@mantine/core";
import { Game } from "@repo/wrapper/server";
import Autoplay from "embla-carousel-autoplay";
import { useMemo, useState } from "react";

export interface CollectionThumbnailCardProps {
  collectionId: string;
}

const CollectionCoverSlide = ({ game }: { game: Game }) => {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return (
    <Carousel.Slide>
      <Image
        src={src ?? GAME_COVER_PLACEHOLDER}
        onError={onError}
        className={"w-full h-full object-cover"}
      />
    </Carousel.Slide>
  );
};

const DEFAULT_CollectionThumbnailCard = ({
  collectionId,
}: CollectionThumbnailCardProps) => {
  const [autoplay] = useState(() => Autoplay({ delay: 4000 }));
  const collectionQuery = useCollection(collectionId);
  const entriesQuery = useCollectionEntriesForCollectionId({
    collectionId,
    offset: 0,
    limit: 10,
    orderBy: {
      addedDate: "DESC",
    },
  });

  const gameIds = entriesQuery.data?.data.map((entry) => entry.gameId) ?? [];

  const gamesQuery = useGames(
    {
      gameIds,
      relations: {
        cover: true,
      },
    },
    false,
    { ownerUserId: collectionQuery.data?.libraryUserId },
  );

  const carouselSlides = useMemo(() => {
    if (gamesQuery.data == undefined || gamesQuery.data.length === 0)
      return [
        <Carousel.Slide key={collectionId + "placeholder-image"}>
          <Image
            src={"/img/game_placeholder.jpeg"}
            className={"w-full h-full object-cover"}
          />
        </Carousel.Slide>,
      ];

    return gamesQuery.data.map((game) => (
      <CollectionCoverSlide key={game.id} game={game} />
    ));
  }, [collectionId, gamesQuery.data]);

  return (
    <Card shadow="sm" padding="md" radius="md" bg={"var(--gn-paper-0)"}>
      <Card.Section>
        <Carousel
          plugins={[autoplay]}
          height={200}
          withControls={false}
          withIndicators
          slideGap={"xs"}
          slideSize={"100%"}
          emblaOptions={{
            loop: true,
          }}
          classNames={{
            indicator: "w-2 h-2 rounded-xl",
          }}
        >
          {carouselSlides}
        </Carousel>
      </Card.Section>
      <Link
        href={`/library/${collectionQuery.data?.libraryUserId}/collection/${collectionId}`}
      >
        <Stack className={"mt-4 gap-2"}>
          <Title size={"h4"}>{collectionQuery.data?.name}</Title>
          <Text className={"text-dimmed"}>
            {collectionQuery.data?.description}
          </Text>
        </Stack>
      </Link>
    </Card>
  );
};

const CollectionThumbnailCard = buildPresenterComponent(
  "CollectionThumbnailCard",
  DEFAULT_CollectionThumbnailCard,
);

export { CollectionThumbnailCard };
