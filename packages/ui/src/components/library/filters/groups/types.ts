import type { LibraryQuery } from "#@/components/library/state/libraryQuery";
import type { LibraryFilterSourceData } from "../useLibraryFilterSourceData";

/**
 * Shared props of every filter group. Groups only edit the draft through
 * `onPatch`; they never navigate nor fetch anything themselves (counts and
 * option names arrive in `source`).
 */
export interface LibraryFilterGroupProps {
  value: LibraryQuery;
  onPatch: (patch: Partial<LibraryQuery>) => void;
  source: LibraryFilterSourceData;
  /** Summary counts next to options (popover and drawer). */
  showCounts?: boolean;
  /** Hidden when the mobile sheet row already renders the title. */
  showHeader?: boolean;
  /** Larger canvas chip controls of the mobile sheet. */
  mobile?: boolean;
}
