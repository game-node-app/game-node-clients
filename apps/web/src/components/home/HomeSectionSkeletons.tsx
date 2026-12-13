import type { PropsWithChildren } from "react";
import { Skeleton } from "@mantine/core";
import { BlogPostCardSkeleton } from "@repo/ui";

/**
 * Placeholders for the deferred `/home` sections. Each one reproduces the
 * layout (and so the height, at every breakpoint) of the section it stands for:
 * the page must not move when the chunk loads and then when the data arrives.
 */
const SectionSkeleton = ({
  titleClassName,
  children,
}: PropsWithChildren<{ titleClassName: string }>) => (
  <div className="flex w-full flex-col" aria-hidden="true">
    <div className={`flex items-center ${titleClassName}`}>
      <Skeleton height={18} width={180} radius="sm" />
    </div>
    {children}
  </div>
);

export const HomeReviewsSkeleton = () => (
  <SectionSkeleton titleClassName="mb-2 h-[25px]">
    <div className="flex h-[440px] gap-2.5 overflow-hidden lg:gap-5">
      {[0, 1, 2, 3].map((index) => (
        <Skeleton
          key={index}
          height="100%"
          className="shrink-0 basis-[90%] sm:basis-[40%] 2xl:basis-[30%]"
        />
      ))}
    </div>
  </SectionSkeleton>
);

export const HomeBlogSkeleton = () => (
  <SectionSkeleton titleClassName="mb-2 h-6 md:h-9">
    <div className="flex gap-2.5 overflow-hidden">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="shrink-0 basis-full lg:basis-[35%] 2xl:basis-1/4"
        >
          <BlogPostCardSkeleton />
        </div>
      ))}
    </div>
    <Skeleton height={42} radius="xl" className="mt-2 md:hidden" />
  </SectionSkeleton>
);

export const HomeCapturesSkeleton = () => (
  <SectionSkeleton titleClassName="mb-3 h-9">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-2">
      <Skeleton className="col-span-2 aspect-[16/10] rounded-md lg:row-span-2 lg:aspect-auto lg:min-h-[340px]" />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="aspect-video rounded-md" />
      ))}
    </div>
  </SectionSkeleton>
);

export const HomeReleasesSkeleton = () => (
  <SectionSkeleton titleClassName="mb-3 h-[30px]">
    <div className="flex gap-4 overflow-hidden p-1">
      {Array.from({ length: 7 }, (_, index) => (
        <Skeleton
          key={index}
          height={308}
          className="shrink-0 basis-[45%] sm:basis-[calc((100%-96px)/7)]"
        />
      ))}
    </div>
  </SectionSkeleton>
);
