import {
  BlogPostsCategorySection,
  BlogPostsFeatured,
  BlogPostsHighlights,
  BlogPostsLatest,
  BlogPostsReviews,
  useBlogCategories,
} from "#@/components";
import { BLOG_CONTAINER_CLASS } from "#@/components/blog/constants";
import { pickBlogHomeCategories } from "#@/components/blog/homeSections";
import { cn } from "#@/util";
import { Stack } from "@mantine/core";

/**
 * Portal home: featured carousel, more highlights by category, latest news beside the reviews,
 * then category columns.
 */
const BlogPostsFeed = () => {
  const categories = useBlogCategories();
  const picked = pickBlogHomeCategories(categories.map(({ id }) => id));
  const byId = (ids: string[]) =>
    ids.flatMap((id) => categories.filter((category) => category.id === id));

  return (
    <Stack className={"w-full min-h-dvh gap-4"}>
      <BlogPostsFeatured />
      <Stack className={cn(BLOG_CONTAINER_CLASS, "gap-14 px-4 pb-12")}>
        <BlogPostsHighlights tabs={byId(picked.tabs)} />
        <div className="grid grid-cols-1 gap-10 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0 lg:border-r lg:border-line lg:pr-10">
            <BlogPostsLatest />
          </div>
          <BlogPostsReviews />
        </div>
        <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 xl:grid-cols-3">
          {byId(picked.columns).map(({ id, title }) => (
            <BlogPostsCategorySection key={id} tag={id} title={title} />
          ))}
        </div>
      </Stack>
    </Stack>
  );
};

export { BlogPostsFeed };
