import { useInfiniteFollowInfo } from "#@/components/follow/hooks/useInfiniteFollowInfo";
import { UserFollowGroup } from "#@/components/follow/input/UserFollowGroup";
import { Group, Skeleton, Stack, Text } from "@mantine/core";
import { useIntersection } from "@mantine/hooks";
import { useCallback, useEffect, useMemo } from "react";
import { FollowInfoRequestDto } from "../../../../../wrapper/src/server";

interface Props {
  criteria: FollowInfoRequestDto.criteria;
  targetUserId: string;
}

const FollowInfoList = ({ criteria, targetUserId }: Props) => {
  // No custom root: the list grows with its content, so it would always
  // intersect its own sentinel and load every page at once.
  const { entry, ref } = useIntersection({
    threshold: 1,
  });

  const { data, fetchNextPage, isLoading, isFetching, isError } =
    useInfiniteFollowInfo({
      criteria,
      targetUserId,
      orderBy: {
        createdAt: "DESC",
      },
    });
  const items = useMemo(() => {
    if (data == undefined) return null;
    const userIds = data.pages.flatMap((response) => {
      return response.data;
    });
    return userIds.map((userId) => {
      return <UserFollowGroup key={userId} userId={userId} mb={"sm"} />;
    });
  }, [data]);

  const isEmpty = !isLoading && (items == undefined || items.length === 0);

  const buildItemsSkeletons = useCallback(() => {
    return new Array(5).fill(0).map((v, i) => {
      return (
        <Group key={i} mb={"sm"}>
          <Skeleton className={"h-9 w-9 rounded-full"} />
          <Skeleton className={"h-6 w-1/2"} />
        </Group>
      );
    });
  }, []);

  useEffect(() => {
    const lastElement = data?.pages[data?.pages.length - 1];
    const hasNextPage = lastElement?.pagination.hasNextPage ?? false;
    const canFetchNextPage =
      lastElement && hasNextPage && !isLoading && !isFetching && !isError;

    if (canFetchNextPage && entry?.isIntersecting) {
      fetchNextPage().then();
    }
  }, [
    entry,
    isLoading,
    isFetching,
    isError,
    fetchNextPage,
    isEmpty,
    data?.pages,
  ]);

  return (
    <Stack w={"100%"}>
      {isEmpty && (
        <Text className={"text-center"} c={"red"}>
          {criteria === "following"
            ? "User is not following anyone."
            : "User has no followers."}
        </Text>
      )}
      {items}
      {(isLoading || isFetching) && buildItemsSkeletons()}
      {!isEmpty && <div id={"last-element-tracker"} ref={ref} />}
    </Stack>
  );
};

export { FollowInfoList };
