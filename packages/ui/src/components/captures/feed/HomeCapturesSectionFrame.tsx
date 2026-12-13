import type { PropsWithChildren, ReactNode } from "react";
import { Skeleton, Text } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { Link } from "#@/util";

/** Full (five groups) mosaic, shared so the skeleton always matches it. */
export const HOME_CAPTURES_MOSAIC = {
  grid: "grid grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-2",
  featured:
    "col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto lg:min-h-[340px]",
  tile: "aspect-video",
};

interface FrameProps extends PropsWithChildren {
  action?: ReactNode;
}

/** Heading and "see all" link around the home captures, loaded or not. */
const HomeCapturesSectionFrame = ({ action, children }: FrameProps) => {
  const { t } = useTranslation();

  return (
    <section
      className={"flex w-full min-w-0 flex-col gap-3"}
      data-slot="home-captures-showcase"
    >
      <div className={"flex flex-wrap items-center justify-between gap-2"}>
        <Text
          component={"h2"}
          fw={600}
          className={"text-foreground text-base leading-tight sm:text-lg"}
        >
          {t("captures.feed.title")}
        </Text>
        <div className={"flex items-center gap-3"}>
          {action}
          <Link
            href={"/captures"}
            className={
              "text-dimmed hover:text-foreground focus-visible:ring-focus inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
            }
          >
            {t("captures.feed.seeAll")}
            <IconArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
};

/** Stands in for `HomeCapturesShowcase` without loading its chunk. */
const HomeCapturesSkeleton = () => (
  <HomeCapturesSectionFrame>
    <div className={HOME_CAPTURES_MOSAIC.grid} aria-busy="true">
      <Skeleton className={`${HOME_CAPTURES_MOSAIC.featured} rounded-md`} />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton
          key={index}
          className={`${HOME_CAPTURES_MOSAIC.tile} rounded-md`}
        />
      ))}
    </div>
  </HomeCapturesSectionFrame>
);

export { HomeCapturesSectionFrame, HomeCapturesSkeleton };
