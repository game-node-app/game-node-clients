import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Modal } from "#@/util";
import { PROJECT_CONTEXT } from "#@/util/projectContext.ts";
import { BaseModalProps } from "#@/util/types/modal-props";
import { useTranslation } from "@repo/locales";
import { lazy, Suspense, useState } from "react";

// The edit form pulls in Tiptap/ProseMirror, @mantine/dates and zod.
// Keep it out of game cards and /game/[id] until the modal is actually opened.
const CollectionEntryEditForm = lazy(() =>
  import("../CollectionEntryEditForm").then((mod) => ({
    default: mod.CollectionEntryEditForm,
  })),
);

interface IGameAddModalProps extends BaseModalProps {
  gameId: number;
}

const CollectionEntryEditModal = ({
  opened,
  onClose,
  gameId,
}: IGameAddModalProps) => {
  const { t } = useTranslation();
  const supportsBreakpoints = PROJECT_CONTEXT.client === "mobile";

  const [currentBreakpoint, setCurrentBreakpoint] = useState(
    supportsBreakpoints ? 0.8 : 1,
  );

  const onMobile = useOnMobile();

  const collectionEntryQuery = useOwnCollectionEntryForGameId(gameId, opened);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        collectionEntryQuery.data != undefined
          ? t("collectionEntry.titles.editGame")
          : t("collectionEntry.titles.addGame")
      }
      fullScreen={onMobile}
      size={"xl"}
      breakpoints={[0.6, 0.8, 1]}
      initialBreakpoint={currentBreakpoint}
      onBreakpointChange={setCurrentBreakpoint}
    >
      {opened && (
        <Suspense fallback={<CenteredLoading />}>
          <CollectionEntryEditForm
            gameId={gameId}
            onClose={onClose}
            showGameInfo={currentBreakpoint >= 1}
          />
        </Suspense>
      )}
    </Modal>
  );
};

export { CollectionEntryEditModal };