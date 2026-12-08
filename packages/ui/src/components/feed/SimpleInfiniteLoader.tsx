import { CenteredLoading, InfiniteLoaderProps } from "#@/components";
import { Text } from "@mantine/core";
import { useIntersection } from "@mantine/hooks";
import { useEffect, useRef } from "react";

const SimpleInfiniteLoader = ({
  hasNextPage,
  isFetching,
  fetchNextPage,
  rootMargin,
  message,
}: InfiniteLoaderProps) => {
  const { ref, entry } = useIntersection({
    threshold: 0.5,
    rootMargin,
  });
  const handledEntry = useRef<IntersectionObserverEntry | null>(null);

  useEffect(() => {
    // Minimum amount of time (ms) since document creation for
    // intersection to be considered valid
    const minimumIntersectionTime = 500;
    const bounds = entry?.rootBounds;
    const rect = entry?.target.getBoundingClientRect();

    if (
      hasNextPage &&
      !isFetching &&
      entry?.isIntersecting &&
      entry.time > minimumIntersectionTime &&
      entry !== handledEntry.current &&
      (!bounds ||
        (rect &&
          rect.bottom >= bounds.top &&
          rect.top <= bounds.bottom &&
          rect.right >= bounds.left &&
          rect.left <= bounds.right))
    ) {
      handledEntry.current = entry;
      fetchNextPage();
    }
  }, [entry, fetchNextPage, hasNextPage, isFetching]);

  return (
    <div ref={ref} id={"last-element-tracker"}>
      {isFetching &&
        (message != undefined ? (
          <Text fz={13} ta={"center"} py={8} className={"text-dimmed-1"}>
            {message}
          </Text>
        ) : (
          <CenteredLoading />
        ))}
    </div>
  );
};

export { SimpleInfiniteLoader };
