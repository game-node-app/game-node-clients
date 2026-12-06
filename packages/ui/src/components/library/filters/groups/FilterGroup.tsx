import type { ReactNode } from "react";
import { LibraryCountBadge } from "#@/components/library/primitives/LibraryCountBadge";
import { cn } from "#@/util";

export interface FilterGroupProps {
  /** Translated group title ("Status", "Platforms", …). */
  label: string;
  /** Selected options of the group, painted as the subtle brand badge. */
  activeCount?: number;
  /** Text badge for non-count selections ("4+", "5"). */
  activeLabel?: string;
  /** The mobile sheet repeats the title in its row, so it hides this header. */
  showHeader?: boolean;
  /** Stable hook for tests and the "Buscar filtro" filtering. */
  groupKey?: string;
  className?: string;
  children: ReactNode;
}

/**
 * One filter group of the panel: the Figma 10px uppercase header with an
 * optional subtle brand badge, followed by its options.
 */
export function FilterGroup({
  label,
  activeCount,
  activeLabel,
  showHeader = true,
  groupKey,
  className,
  children,
}: FilterGroupProps) {
  const hasActiveCount = activeCount != null && activeCount > 0;

  return (
    <section
      data-filter-group={groupKey}
      className={cn("flex w-full flex-col gap-2", className)}
    >
      {showHeader ? (
        <div className="flex w-full items-center gap-1.5">
          <h3 className="min-w-0 flex-1 text-[10px] font-semibold uppercase tracking-wide text-dimmed-1">
            {label}
          </h3>
          {activeLabel != null ? (
            <span
              className="inline-flex shrink-0 items-center rounded-full bg-brand/[0.12] px-1.5 py-px text-[10px] font-semibold leading-4 text-brand tabular-nums"
              data-slot="library-filter-group-badge"
            >
              {activeLabel}
            </span>
          ) : hasActiveCount ? (
            <LibraryCountBadge count={activeCount ?? 0} variant="subtle" />
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
