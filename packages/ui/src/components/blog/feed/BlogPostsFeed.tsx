import {
  BlogPostsCategorySection,
  BlogPostsFeatured,
  useBlogCategories,
} from "#@/components";
import { Stack } from "@mantine/core";

const BlogPostsFeed = () => {
  const categories = useBlogCategories();

  return (
    <Stack className={"w-full min-h-dvh"}>
      <BlogPostsFeatured />
      <Stack className={"w-full gap-8 mt-4"}>
        {categories.map(({ id, title }) => (
          <BlogPostsCategorySection key={id} tag={id} title={title} />
        ))}
      </Stack>
    </Stack>
  );
};

export { BlogPostsFeed };
