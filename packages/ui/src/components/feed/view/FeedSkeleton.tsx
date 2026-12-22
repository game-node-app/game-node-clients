import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";

/** Shown while the first page of a feed or post list loads. */
export function FeedSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      role={"status"}
      aria-label={t("feed.states.loading")}
      aria-busy
      data-slot="feed-skeleton"
      className={"flex flex-col gap-2 py-2"}
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className={"min-w-0 py-4"}>
          <div className={"flex items-center gap-3 pb-3"}>
            <Skeleton circle height={40} width={40} />
            <div className={"flex-1"}>
              <Skeleton height={12} width={"40%"} radius={"xl"} />
              <Skeleton
                height={10}
                width={"60%"}
                radius={"xl"}
                className={"mt-1.5"}
              />
            </div>
          </div>
          <Skeleton className={"aspect-video w-full"} radius={"lg"} />
          <div className={"mt-2 flex items-center gap-2"}>
            <Skeleton height={24} width={56} radius={"xl"} />
            <Skeleton height={24} width={56} radius={"xl"} />
            <Skeleton height={24} width={24} radius={"xl"} />
          </div>
        </div>
      ))}
    </div>
  );
}
