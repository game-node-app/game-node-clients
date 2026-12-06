import { useEffect, useState } from "react";
import { Tooltip } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import type { LibraryEntryStatus } from "#@/components/library/state";
import {
  getLibraryStatusLabelKey,
  LIBRARY_STATUS_TOKENS,
} from "#@/components/library/primitives/types";
import { useLibraryNavigation } from "./navigation";

/** Same order as the rail, so the bar reads like its status list. */
const SPECTRUM_ORDER: LibraryEntryStatus[] = [
  "playing",
  "finished",
  "planned",
  "dropped",
  "ongoing",
];

export interface LibraryStatusSpectrumProps {
  className?: string;
}

/**
 * The library's shape in one line: a segmented bar where each status takes
 * its share of the whole library (unfiltered summary). Each segment is a
 * shortcut to that status; the active status stays lit and the rest dim.
 * Segments grow in from zero once on load and glide when counts change.
 */
export function LibraryStatusSpectrum({
  className,
}: LibraryStatusSpectrumProps) {
  const { t, i18n } = useTranslation();
  const { librarySummary, query } = useLibrary();
  const navigation = useLibraryNavigation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  // Start collapsed so the first paint can grow into the real proportions.
  const [revealed, setRevealed] = useState(false);

  const segments = SPECTRUM_ORDER.map((status) => ({
    status,
    count:
      librarySummary?.statuses?.find((facet) => facet.value === status)
        ?.count ?? 0,
  })).filter((segment) => segment.count > 0);
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  const hasData = total > 0;

  useEffect(() => {
    if (!hasData) return;
    const frame = window.requestAnimationFrame(() => setRevealed(true));
    return () => window.cancelAnimationFrame(frame);
  }, [hasData]);

  if (!hasData) return null;

  const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const count = new Intl.NumberFormat(locale);
  const onlyStatus = query.status.length === 1 ? query.status[0] : undefined;
  const filtering = query.status.length > 0;

  return (
    <div
      role="group"
      aria-label={t("library.header.spectrum.label")}
      className={cn("flex h-2 w-full items-center gap-0.5", className)}
      data-slot="library-status-spectrum"
    >
      {segments.map(({ status, count: value }) => {
        const share = (value / total) * 100;
        const label = t("library.header.spectrum.segment", {
          status: t(getLibraryStatusLabelKey(status)),
          count: count.format(value),
          percent: percent.format(share),
        });
        const lit = !filtering || query.status.includes(status);
        return (
          <Tooltip
            key={status}
            label={label}
            position="bottom"
            withArrow
            openDelay={120}
          >
            <button
              type="button"
              aria-label={label}
              aria-pressed={onlyStatus === status}
              onClick={() =>
                onlyStatus === status
                  ? navigation.goToAllGames()
                  : navigation.goToStatus(status)
              }
              style={{ flexGrow: revealed ? value : 0 }}
              className={cn(
                "h-1.5 min-w-1 basis-0 rounded-full transition-[flex-grow,opacity,height] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:h-2 focus-visible:h-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none",
                LIBRARY_STATUS_TOKENS[status].dot,
                lit ? "opacity-100" : "opacity-25 hover:opacity-60",
              )}
              data-status={status}
            />
          </Tooltip>
        );
      })}
    </div>
  );
}
