import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  BulkRemoveActionDto,
  type FindCollectionEntriesDto,
} from "@repo/wrapper/server";
import { useLibraryBulkAction } from "#@/components/library/hooks/useLibraryBulkAction";
import { Modal } from "#@/util";

export interface LibraryRemoveEntriesModalProps {
  /** Explicit selection; ignored when `filters` is given. */
  entryIds: string[];
  opened: boolean;
  onClose: () => void;
  onRemoved?: (changed: number) => void;
  /**
   * "Select all N" selection: remove every entry matching the current filters
   * instead of the loaded ids (orderBy/limit/offset must already be stripped).
   */
  filters?: FindCollectionEntriesDto;
  /** Number of entries the confirmation refers to (defaults to `entryIds`). */
  count?: number;
}

/**
 * Confirmation dialog shared by the cover menu, the desktop bulk bar and the
 * mobile selection bar. It sends `{ type: "remove" }` with the explicit ids or
 * with the current filters, and reports how many entries actually changed.
 */
export function LibraryRemoveEntriesModal({
  entryIds,
  opened,
  onClose,
  onRemoved,
  filters,
  count,
}: LibraryRemoveEntriesModalProps) {
  const { t } = useTranslation();
  const bulkAction = useLibraryBulkAction();
  const total = count ?? entryIds.length;

  const confirm = () => {
    bulkAction.mutate(
      {
        ...(filters != null ? { filters } : { entryIds: [...entryIds] }),
        action: { type: BulkRemoveActionDto.type.REMOVE },
      },
      {
        onSuccess: (result) => {
          notifications.show({
            message: t("library.notifications.removed", {
              count: result.changed,
            }),
          });
          onRemoved?.(result.changed);
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("library.bulk.removeTitle", { count: total })}
      centered
      size="sm"
    >
      <Stack gap="lg">
        <Text size="sm" className="text-nav-muted">
          {t("library.bulk.removeDescription")}
        </Text>
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={onClose}>
            {t("library.actions.cancel")}
          </Button>
          <Button
            className="bg-status-danger-text text-on-danger hover:bg-status-danger-text/90"
            loading={bulkAction.isPending}
            onClick={confirm}
          >
            {t("library.actions.removeConfirm")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
