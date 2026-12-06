import { useEffect, useRef, useState, type ReactNode } from "react";
import { Popover } from "@mantine/core";
import type { LibraryView } from "@repo/wrapper/server";
import type { LibraryQuery } from "#@/components/library/state/libraryQuery";
import { FiltersPanel } from "./FiltersPanel";
import { LibrarySaveViewModal } from "./LibrarySaveViewModal";

/** W3 popover width; narrower viewports clamp it to the content column. */
const POPOVER_WIDTH = 880;
const POPOVER_MIN_WIDTH = 320;
/** Gap between the toolbar row and the popover, and the viewport margin. */
const POPOVER_GAP = 8;
const VIEWPORT_MARGIN = 16;
const POPOVER_MIN_HEIGHT = 280;

interface PopoverLayout {
  /** Extra distance below the button so the popover starts under the toolbar row. */
  mainAxis: number;
  /** Horizontal shift that aligns the popover with the content column. */
  crossAxis: number;
  width: number;
  maxHeight: number;
}

/**
 * Advanced filters popover for desktop (design.md §1 filters/, Figma W3).
 *
 * Renders the three-column popover aligned to the left edge of the content
 * column, right below the toolbar row, with a draft query, every filter group,
 * "Buscar filtro", the live "<n> de <total> jogos correspondem" preview
 * (300 ms debounce, total-only summary), "Limpar tudo", "Salvar como visão"
 * and "Mostrar <n> jogos". The header and footer stay visible and the body
 * scrolls inside the viewport. Changes only reach the URL on confirm.
 */
export interface LibraryFiltersPopoverProps {
  opened: boolean;
  onClose: () => void;
  /** Popover target: the toolbar "Filtros" button (owned by the toolbar). */
  children: ReactNode;
  /** Called after the footer saves a view, so the screen can mark it active. */
  onViewSaved?: (view: LibraryView) => void;
}

export function LibraryFiltersPopover({
  opened,
  onClose,
  children,
  onViewSaved,
}: LibraryFiltersPopoverProps) {
  const [saveViewOpened, setSaveViewOpened] = useState(false);
  /** Draft captured when "Save view" is clicked; kept while the dialog closes. */
  const [saveViewQuery, setSaveViewQuery] = useState<LibraryQuery | null>(null);
  const [layout, setLayout] = useState<PopoverLayout | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);

  // Anchor the popover to the content column instead of the "Filtros" button:
  // left edge under the header/search and top right below the whole toolbar
  // row. The measured width/height keep it inside the viewport at 1024/768.
  useEffect(() => {
    if (!opened) return;

    const measure = () => {
      const trigger = triggerRef.current;
      const toolbar = trigger?.parentElement;
      const column = toolbar?.parentElement;
      if (!trigger || !toolbar || !column) return;

      const triggerRect = trigger.getBoundingClientRect();
      const toolbarRect = toolbar.getBoundingClientRect();
      const columnRect = column.getBoundingClientRect();
      const left = Math.max(0, columnRect.left);
      const viewportAvailable = window.innerWidth - left - VIEWPORT_MARGIN;
      // jsdom reports a zero width; fall back to the viewport bounds there.
      const columnAvailable =
        columnRect.width > 0 ? columnRect.width : viewportAvailable;
      const width = Math.min(
        POPOVER_WIDTH,
        Math.max(
          POPOVER_MIN_WIDTH,
          Math.min(columnAvailable, viewportAvailable),
        ),
      );
      const top = toolbarRect.bottom + POPOVER_GAP;

      setLayout({
        mainAxis:
          POPOVER_GAP + Math.max(0, toolbarRect.bottom - triggerRect.bottom),
        crossAxis: columnRect.left - triggerRect.left,
        width,
        maxHeight: Math.max(
          POPOVER_MIN_HEIGHT,
          window.innerHeight - top - VIEWPORT_MARGIN,
        ),
      });
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [opened]);

  const handleClose = () => {
    setSaveViewOpened(false);
    onClose();
  };

  const openSaveView = (query: LibraryQuery) => {
    setSaveViewQuery(query);
    setSaveViewOpened(true);
  };

  const handleViewSaved = (view: LibraryView) => {
    onViewSaved?.(view);
    handleClose();
  };

  // The dialog lives outside the Popover so its key/pointer events do not
  // bubble (through the React tree) into the dropdown, which would close the
  // popover on Escape, and so it survives the popover closing.
  return (
    <>
      <Popover
        opened={opened}
        onChange={(nextOpened) => {
          if (!nextOpened) handleClose();
        }}
        position="bottom-start"
        offset={{
          mainAxis: layout?.mainAxis ?? POPOVER_GAP,
          crossAxis: layout?.crossAxis ?? 0,
        }}
        middlewares={{ flip: false, shift: { padding: VIEWPORT_MARGIN } }}
        withinPortal
        shadow="none"
        closeOnClickOutside={!saveViewOpened}
        closeOnEscape={!saveViewOpened}
        styles={{
          dropdown: {
            padding: 0,
            border: "none",
            background: "transparent",
            boxShadow: "none",
          },
        }}
      >
        <Popover.Target>
          <span ref={triggerRef} className="inline-flex shrink-0">
            {children}
          </span>
        </Popover.Target>
        <Popover.Dropdown data-slot="library-filters-popover">
          <FiltersPanel
            variant="popover"
            opened={opened}
            onClose={handleClose}
            onSaveView={openSaveView}
            width={layout?.width}
            maxHeight={layout?.maxHeight}
          />
        </Popover.Dropdown>
      </Popover>
      <LibrarySaveViewModal
        opened={saveViewOpened}
        onClose={() => setSaveViewOpened(false)}
        query={saveViewQuery ?? undefined}
        onSaved={handleViewSaved}
      />
    </>
  );
}
