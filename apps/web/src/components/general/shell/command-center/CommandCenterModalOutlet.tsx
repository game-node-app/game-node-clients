import dynamic from "next/dynamic";
import { useCommandCenterContext } from "./context/CommandCenterContext";

/**
 * Every modal here is closed on first render. They drag Tiptap/ProseMirror and
 * `@mantine/dates` along, so each one is its own client-only chunk and only
 * mounts while it is actually open.
 */
const CollectionEntryEditModal = dynamic(
  () =>
    import("@repo/ui/lazy/CollectionEntryEditModal").then(
      (module) => module.CollectionEntryEditModal,
    ),
  { ssr: false },
);
const CollectionEntryRemoveModal = dynamic(
  () =>
    import("@repo/ui/lazy/CollectionEntryRemoveModal").then(
      (module) => module.CollectionEntryRemoveModal,
    ),
  { ssr: false },
);
const PreferredPlatformsViewModal = dynamic(
  () =>
    import("@repo/ui/lazy/PreferredPlatformsViewModal").then(
      (module) => module.PreferredPlatformsViewModal,
    ),
  { ssr: false },
);

export const CommandCenterModalOutlet = () => {
  const { modal, payload, closeModal } = useCommandCenterContext();

  return (
    <>
      {payload != null && modal === "gameAddEditForm" && (
        <CollectionEntryEditModal
          opened={true}
          onClose={closeModal}
          gameId={payload.id!}
        />
      )}
      {payload != null && modal === "gameRemoveForm" && (
        <CollectionEntryRemoveModal
          opened={true}
          onClose={closeModal}
          gameId={payload.id!}
        />
      )}
      {modal === "preferredPlatforms" && (
        <PreferredPlatformsViewModal opened={true} onClose={closeModal} />
      )}
    </>
  );
};
