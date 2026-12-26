import { DetailsCard, useGamesByCollectionType } from "#@/components";
import { GameCollectionTypeItem } from "#@/components/game/collection/GameCollectionTypeItem";
import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { FindGamesByCollectionTypeRequestDto } from "@repo/wrapper/server";
import { useMemo } from "react";
import { match } from "ts-pattern";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

const GameCollectionType = FindGamesByCollectionTypeRequestDto.collectionType;

type Props = Omit<FindGamesByCollectionTypeRequestDto, "relations">;

const GameCollectionTypeView = ({
  collectionType,
  offset,
  limit = 5,
}: Props) => {
  const { t } = useTranslation();
  const { data, isLoading } = useGamesByCollectionType({
    collectionType,
    offset,
    limit,
    relations: {
      cover: true,
    },
  });

  const titleByCollectionType = useMemo(() => {
    return match(collectionType)
      .with(GameCollectionType.UPCOMING, () =>
        t("game.collectionTypes.upcoming"),
      )
      .with(GameCollectionType.RECENTLY_RELEASED, () =>
        t("game.collectionTypes.recentReleases"),
      )
      .exhaustive();
  }, [collectionType, t]);

  if (isLoading) {
    return <PageSkeleton />;
  }

  return (
    <DetailsCard title={titleByCollectionType}>
      <Stack>
        {data?.data.map((game) => (
          <GameCollectionTypeItem
            key={game.id}
            collectionType={collectionType}
            game={game}
          />
        ))}
      </Stack>
    </DetailsCard>
  );
};

export { GameCollectionTypeView };
