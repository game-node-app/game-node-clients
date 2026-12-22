import { Skeleton, Stack, type StackProps } from "@mantine/core";

import { cn } from "#@/util/cn";

export interface PageSkeletonProps extends StackProps {
  /** Disable when the page already shows its own title (default true). */
  withHeader?: boolean;
}

/**
 * Generic placeholder for a page or tab whose content is still loading.
 * Use `CenteredLoading` for small areas such as modals and list footers.
 */
function PageSkeleton({
  withHeader = true,
  className,
  ...others
}: PageSkeletonProps) {
  return (
    <Stack
      w={"100%"}
      gap={"lg"}
      aria-busy={"true"}
      data-testid={"page-skeleton"}
      className={cn("py-2", className)}
      {...others}
    >
      {withHeader && (
        <Stack gap={"xs"}>
          <Skeleton h={32} w={"40%"} maw={280} />
          <Skeleton h={14} w={"70%"} maw={460} />
        </Stack>
      )}
      <div className={"grid gap-4 lg:grid-cols-2"}>
        <Skeleton h={160} radius={"md"} />
        <Skeleton h={160} radius={"md"} />
      </div>
      <div className={"grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"}>
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} h={180} radius={"md"} />
        ))}
      </div>
    </Stack>
  );
}

export { PageSkeleton };
