import { Skeleton, Stack } from "@mantine/core";
import { ActivityResponseDto as Activity } from "@repo/wrapper/server";

interface Props {
  count: number;
  /** Review rows are taller: they also show the rating. */
  type?: Activity.type;
}

/** Loading state of a list of `ActivityItem`, close to its final height. */
const ActivityItemSkeletons = ({ count, type }: Props) => (
  <Stack className="w-full" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => (
      <Skeleton
        key={index}
        height={type === Activity.type.REVIEW ? 94 : 70}
        radius="sm"
      />
    ))}
  </Stack>
);

export { ActivityItemSkeletons };
