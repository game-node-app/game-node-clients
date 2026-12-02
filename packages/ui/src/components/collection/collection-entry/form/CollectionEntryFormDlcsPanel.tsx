import {
  GameSelectView,
  IGameAddFormProps,
  TGameAddOrUpdateValues,
  useRelatedGames,
} from "#@/components";
import { Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useCallback, useMemo } from "react";
import { useFormContext } from "react-hook-form";

const CollectionEntryFormDlcsPanel = ({
  gameId,
}: Pick<IGameAddFormProps, "gameId">) => {
  const { t } = useTranslation();
  const { watch, setValue } = useFormContext<TGameAddOrUpdateValues>();

  const relatedGamesQuery = useRelatedGames(gameId);

  const selectedGameIds = watch("relatedGamesIds");

  const relatedGames = useMemo(() => {
    if (relatedGamesQuery.data == undefined) {
      return [];
    }

    return [
      ...relatedGamesQuery.data.dlcs,
      ...relatedGamesQuery.data.expansions,
    ];
  }, [relatedGamesQuery.data]);

  const onSelected = useCallback(
    (gameId: number) => {
      const existingIndex = selectedGameIds.indexOf(gameId);
      if (existingIndex !== -1) {
        const updatedArray = selectedGameIds.toSpliced(existingIndex, 1);
        setValue("relatedGamesIds", updatedArray);
        return;
      }

      setValue("relatedGamesIds", selectedGameIds.concat(gameId));
    },
    [selectedGameIds, setValue],
  );

  return (
    <Stack>
      <Title size={"h4"}>{t("collectionEntry.dlcs.title")}</Title>
      <Text className={"text-dimmed text-sm"}>
        {t("collectionEntry.dlcs.description")}
      </Text>
      <GameSelectView>
        <GameSelectView.Actions
          onSelectAll={() => {
            const relatedGameIds = relatedGames.map((game) => game.id);
            if (selectedGameIds.length === relatedGameIds.length) {
              setValue("relatedGamesIds", []);
              return;
            }

            setValue("relatedGamesIds", relatedGameIds);
          }}
          isAllGamesSelected={selectedGameIds.length === relatedGames.length}
        ></GameSelectView.Actions>
        <GameSelectView.Content
          items={relatedGames}
          onSelected={onSelected}
          checkIsSelected={(gameId) => {
            return selectedGameIds.includes(gameId);
          }}
          excludeItemsInLibrary={true}
        />
      </GameSelectView>
    </Stack>
  );
};

export { CollectionEntryFormDlcsPanel };