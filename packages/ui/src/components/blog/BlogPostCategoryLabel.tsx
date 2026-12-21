import { cn } from "#@/util";
import { Text } from "@mantine/core";
import { BlogTagDto } from "@repo/wrapper/server";
import { useBlogCategories } from "./hooks/useBlogCategories";

interface Props {
  tags: BlogTagDto[];
  className?: string;
}

/**
 * The post's first CMS tag as a plain, muted line, using the same translated name as the
 * category tabs.
 */
const BlogPostCategoryLabel = ({ tags, className }: Props) => {
  const categories = useBlogCategories();
  const category = tags[0];
  if (!category) return null;

  return (
    <Text
      component="span"
      size="xs"
      c="dimmed"
      className={cn("font-semibold [overflow-wrap:anywhere]", className)}
    >
      {categories.find(({ id }) => id === category.id)?.title ?? category.name}
    </Text>
  );
};

export { BlogPostCategoryLabel };
