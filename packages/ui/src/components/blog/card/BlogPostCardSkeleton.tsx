import { AspectRatio, Card, Skeleton, Stack } from "@mantine/core";

/** Loading state of `BlogPostCard`: same padding, cover ratio and text block. */
const BlogPostCardSkeleton = () => (
  <Card
    radius="lg"
    padding="sm"
    className="h-full w-full bg-paper-1"
    aria-hidden="true"
  >
    <AspectRatio ratio={16 / 10}>
      <Skeleton radius="md" />
    </AspectRatio>
    <Stack className="h-44 gap-2 px-1 pt-3">
      <Skeleton height={12} width="30%" />
      <Skeleton height={20} width="90%" />
      <Skeleton height={20} width="60%" />
      <Skeleton height={12} className="mt-1" />
      <Skeleton height={12} width="75%" />
      <Skeleton height={20} width="40%" className="mt-auto" />
    </Stack>
  </Card>
);

export { BlogPostCardSkeleton };
