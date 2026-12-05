import {
  LibraryProvider,
  useLibrary,
} from "#@/components/library/context/LibraryContext";
import { LibraryDesktopLayout } from "#@/components/library/desktop/LibraryDesktopLayout";
import { LibraryMobileLayout } from "#@/components/library/mobile/LibraryMobileLayout";
import { LibraryGamePanel } from "#@/components/library/panel/LibraryGamePanel";

export interface LibraryScreenProps {
  /** User whose library is shown. */
  ownerId: string;
  /** When set, the page shows one collection of that library. */
  collectionId?: string;
  /** Opens the collection directly in reorder mode. */
  initialReorderMode?: boolean;
}

/**
 * Single entry point of the redesigned library, shared by web and mobile.
 * The layout switches on the viewport (< 768 px uses the mobile layout) and
 * every child reads the shared state from `LibraryProvider`.
 */
export function LibraryScreen({
  ownerId,
  collectionId,
  initialReorderMode,
}: LibraryScreenProps) {
  if (!ownerId) return null;

  return (
    <LibraryProvider
      ownerId={ownerId}
      collectionId={collectionId}
      initialReorderMode={initialReorderMode}
    >
      <LibraryScreenBody />
    </LibraryProvider>
  );
}

function LibraryScreenBody() {
  const { breakpoint, panelEntry } = useLibrary();
  const isMobile = breakpoint === "mobile";
  const hasPanel = breakpoint === "laptop" || breakpoint === "desktop";

  return (
    <div className="relative flex w-full items-start gap-4">
      <div className="flex min-w-0 flex-1">
        {isMobile ? <LibraryMobileLayout /> : <LibraryDesktopLayout />}
      </div>
      {/* ≥ 1280 px the panel takes its own column and shrinks the content;
          1024–1279 px it overlays the right edge of the grid. */}
      {hasPanel && panelEntry != null ? <LibraryGamePanel /> : null}
    </div>
  );
}
