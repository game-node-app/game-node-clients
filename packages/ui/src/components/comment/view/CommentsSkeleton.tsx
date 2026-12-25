import { Skeleton } from "@mantine/core";

/** Placeholder rows shaped like comments, shown while the first page loads. */
export function CommentsSkeleton({ count }: { count: number }) {
  const rows = Math.min(Math.max(count, 1), 3);

  return (
    <div data-slot={"comments-skeleton"} aria-busy>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={"border-line flex gap-2.5 border-b py-3"}>
          <Skeleton height={36} width={36} circle />
          <div className={"flex min-w-0 flex-1 flex-col gap-2 pt-1"}>
            <Skeleton height={12} width={140} radius={"sm"} />
            <Skeleton height={12} width={"70%"} radius={"sm"} />
            <Skeleton height={12} width={90} radius={"sm"} mt={8} />
          </div>
        </div>
      ))}
    </div>
  );
}
