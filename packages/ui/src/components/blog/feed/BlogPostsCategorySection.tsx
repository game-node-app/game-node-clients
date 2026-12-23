import { BLOG_CATEGORY_POSTS_LIMIT, useBlogPosts } from "#@/components";
import { BlogCategoryIcon } from "#@/components/blog/feed/BlogSectionIcons";
import { BlogPostsSectionHeader } from "#@/components/blog/feed/BlogPostsSectionHeader";
import { BlogPostsStory } from "#@/components/blog/feed/BlogPostsStory";
import { Skeleton } from "@mantine/core";

interface Props {
  /** Tag id to filter by. */
  tag: string;
  title: string;
}

/**
 * One category column: two cover cards over three rows. Renders nothing when the category has no
 * posts.
 */
const BlogPostsCategorySection = ({ tag, title }: Props) => {
  const { data, isLoading } = useBlogPosts({
    tag,
    limit: BLOG_CATEGORY_POSTS_LIMIT,
  });

  if (!isLoading && !data?.data.length) return null;

  const posts = data?.data ?? [];

  return (
    <section className="w-full min-w-0">
      <BlogPostsSectionHeader
        icon={BlogCategoryIcon}
        title={title}
        href={`/blog/archive?tag=${encodeURIComponent(tag)}`}
      />
      <div className="flex flex-col gap-4">
        {isLoading && <Skeleton h={360} radius="md" />}
        {posts.slice(0, 2).map((post) => (
          <BlogPostsStory
            key={post.id}
            post={post}
            variant="tile"
            showCategory={false}
          />
        ))}
        {posts.slice(2).map((post) => (
          <BlogPostsStory
            key={post.id}
            post={post}
            variant="compact"
            showCategory={false}
          />
        ))}
      </div>
    </section>
  );
};

export { BlogPostsCategorySection };
