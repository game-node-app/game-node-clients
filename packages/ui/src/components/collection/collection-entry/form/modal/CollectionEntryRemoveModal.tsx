import { useOwnCollectionEntryForGameId } from "#@/components";
import { BaseModalProps, createErrorNotification, Modal } from "#@/util";
import { Button, Group, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CollectionsEntriesService } from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SessionAuth } from "#@/components/auth/SessionAuth";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";

interface ICollectionEntryRemoveModalProps extends BaseModalProps {
  gameId: number;
  onSuccess?: () => void;
  onError?: (err: Error) => void;
}

const CollectionEntryRemoveModal = ({
  gameId,
  onSuccess,
  onError,
  onClose,
  opened,
}: ICollectionEntryRemoveModalProps) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const collectionEntriesQuery = useOwnCollectionEntryForGameId(gameId);
  const collectionEntryRemoveMutation = useMutation({
    mutationFn: (entryId: string) => {
      return CollectionsEntriesService.collectionsEntriesControllerDeleteOwnEntryV1(
        entryId,
      );
    },
    onSuccess: () => {
      void invalidateLibraryContentQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["review"] });
      onSuccess?.();
    },
    onError: (error) => {
      console.error(error);
      createErrorNotification(error);
      onError?.(error);
    },
  });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("collection.removeGame")}
      centered
    >
      <SessionAuth>
        <Stack justify={"center"} w={"100%"} ta={"center"}>
          <Text fz={"lg"}>{t("collectionEntry.messages.removeWarning")}</Text>
          <Text c={"dimmed"} fz={"sm"}>
            {t("collectionEntry.messages.moveHint")}
          </Text>
          <Text>{t("collectionEntry.messages.confirmRemove")}</Text>
          <Group wrap={"nowrap"} justify={"center"}>
            <Button onClick={onClose} color={"blue"}>
              {t("actions.no")}
            </Button>
            <Button
              onClick={() => {
                if (collectionEntriesQuery.data) {
                  collectionEntryRemoveMutation.mutate(
                    collectionEntriesQuery.data.id,
                  );
                  onClose();
                }
              }}
              color={"red"}
            >
              {t("actions.yes")}
            </Button>
          </Group>
        </Stack>
      </SessionAuth>
    </Modal>
  );
};

export { CollectionEntryRemoveModal };