import { useState } from "react";
import type { LibraryView } from "@repo/wrapper/server";
import { Modal } from "#@/util";
import { FiltersPanel } from "./FiltersPanel";

/**
 * Mobile filters bottom sheet (design.md §1 filters/, Figma M2).
 *
 * Renders the same shared filter groups in a sheet with a fixed footer
 * ("<n> de <total> jogos correspondem", "Limpar tudo" and "Mostrar <n> jogos"),
 * through the injected `Modal` presenter (`ion-modal` in the app).
 */
export interface LibraryFiltersSheetProps {
  opened: boolean;
  onClose: () => void;
  onViewSaved?: (view: LibraryView) => void;
}

export function LibraryFiltersSheet({
  opened,
  onClose,
  onViewSaved,
}: LibraryFiltersSheetProps) {
  // Modals close on a window-level Escape listener: keep this one open while
  // the nested save-view dialog handles the key.
  const [saveViewOpened, setSaveViewOpened] = useState(false);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      closeOnEscape={!saveViewOpened}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.85, 1]}
      initialBreakpoint={0.85}
      expandToScroll={false}
      styles={{
        inner: { padding: 0, alignItems: "flex-end" },
        content: {
          height: "85dvh",
          maxHeight: "85dvh",
          borderRadius: "20px 20px 0 0",
          background: "var(--gn-nav-surface)",
        },
        body: { height: "100%", padding: 0 },
      }}
    >
      <FiltersPanel
        variant="sheet"
        opened={opened}
        onClose={onClose}
        onViewSaved={onViewSaved}
        onNestedModalOpenChange={setSaveViewOpened}
      />
    </Modal>
  );
}
