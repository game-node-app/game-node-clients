import type { LibraryView } from "@repo/wrapper/server";
import { Modal } from "#@/util";
import { FiltersPanel } from "./FiltersPanel";

/**
 * Side drawer with the filters for the 768–1023 px tier (design.md §4).
 *
 * Shares the filter groups and the draft/apply flow with the popover; the
 * drawer is rendered through the injected `Modal` presenter so the mobile app
 * can present it as an overlay.
 */
export interface LibraryFiltersDrawerProps {
  opened: boolean;
  onClose: () => void;
  onViewSaved?: (view: LibraryView) => void;
}

export function LibraryFiltersDrawer({
  opened,
  onClose,
  onViewSaved,
}: LibraryFiltersDrawerProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      transitionProps={{ transition: "slide-left", duration: 200 }}
      styles={{
        inner: { padding: 0, justifyContent: "flex-end" },
        content: {
          height: "100dvh",
          maxHeight: "none",
          width: 420,
          maxWidth: "100%",
          borderRadius: 0,
          background: "var(--gn-nav-raised)",
        },
        body: { height: "100%", padding: 0 },
      }}
    >
      <FiltersPanel
        variant="drawer"
        opened={opened}
        onClose={onClose}
        onViewSaved={onViewSaved}
      />
    </Modal>
  );
}
