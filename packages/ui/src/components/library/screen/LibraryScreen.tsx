import { useEffect } from "react";
import {
  LibraryProvider,
  useLibrary,
} from "#@/components/library/context/LibraryContext";
import { consumePendingLibraryScrollY } from "#@/components/library/state/libraryEntryNavigation";
import { LibraryDesktopLayout } from "#@/components/library/desktop/LibraryDesktopLayout";
import { LibraryMobileLayout } from "#@/components/library/mobile/LibraryMobileLayout";
import { LibraryGamePanel } from "#@/components/library/panel/LibraryGamePanel";
import { useRouter } from "#@/util";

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
  const router = useRouter();
  const isMobile = breakpoint === "mobile";
  const queryString = router.query.toString();
  const href = `${router.pathname}${queryString.length > 0 ? `?${queryString}` : ""}`;

  // Coming back from an entry page: restore the listing scroll position saved
  // when the cover/row was opened (consumed once, only for the same URL).
  useEffect(() => {
    const scrollY = consumePendingLibraryScrollY(href);
    if (scrollY == null || scrollY <= 0 || typeof window === "undefined") {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, left: 0, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [href]);

  return (
    <div className="relative flex w-full items-start gap-4">
      <div className="flex min-w-0 flex-1">
        {isMobile ? <LibraryMobileLayout /> : <LibraryDesktopLayout />}
      </div>
      {/* ≥ 1280 px the panel takes its own column and shrinks the content;
          1024–1279 px it overlays the right edge of the grid; below 1024 px
          the panel renders itself as a bottom-sheet modal. */}
      {panelEntry != null ? <LibraryGamePanel /> : null}
    </div>
  );
}
