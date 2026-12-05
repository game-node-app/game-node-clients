import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface LibraryLoadingStateProps {
  /** Number of card columns of the current grid. Defaults to 5. */
  columns?: number;
  /** Number of skeleton rows. Defaults to 2. */
  rows?: number;
  /** Also shows the three toolbar placeholder pills of the Figma board. */
  showToolbar?: boolean;
  className?: string;
}

const SKELETON_TONE = "[&::after]:!bg-nav-raised";

/**
 * Figma "Carregando (mesmas colunas da grade atual)": card skeletons in the
 * real grid's column count and cover aspect, with optional toolbar pills.
 */
export function LibraryLoadingState({
  columns = 5,
  rows = 2,
  showToolbar = false,
  className,
}: LibraryLoadingStateProps) {
  const { t } = useTranslation();
  const safeColumns = Math.min(8, Math.max(1, columns));
  const safeRows = Math.max(1, rows);

  return (
    <div
      role="status"
      aria-label={t("library.states.loading.label")}
      className={cn("flex w-full flex-col gap-4", className)}
      data-slot="library-loading-state"
    >
      {showToolbar ? (
        <div className="flex items-center gap-2" aria-hidden>
          <Skeleton
            height={28}
            width={170}
            radius={8}
            className={SKELETON_TONE}
          />
          <Skeleton
            height={28}
            width={70}
            radius={8}
            className={SKELETON_TONE}
          />
          <Skeleton
            height={28}
            width={70}
            radius={8}
            className={SKELETON_TONE}
          />
        </div>
      ) : null}
      <div
        className="grid w-full gap-x-3.5 gap-y-6"
        style={{
          gridTemplateColumns: `repeat(${safeColumns}, minmax(0, 1fr))`,
        }}
        aria-hidden
      >
        {Array.from({ length: safeColumns * safeRows }, (_, index) => (
          <div
            key={index}
            className="flex min-w-0 flex-col gap-1.5"
            data-slot="library-loading-card"
          >
            <Skeleton
              className={cn(
                "aspect-[3/4] w-full rounded-[10px]",
                SKELETON_TONE,
              )}
            />
            <Skeleton
              height={10}
              width="70%"
              radius={4}
              className={SKELETON_TONE}
            />
            <Skeleton
              height={8}
              width="44%"
              radius={4}
              className={SKELETON_TONE}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
