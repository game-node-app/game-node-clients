import {
  BLOG_FEATURED_POSTS_LIMIT,
  BLOG_LATEST_POSTS_LIMIT,
  useBlogPosts,
} from "#@/components";
import { BlogPostsSectionHeader } from "#@/components/blog/feed/BlogPostsSectionHeader";
import { BlogPostsFeatureBanner } from "#@/components/blog/feed/BlogPostsFeatureBanner";
import { BlogLatestIcon } from "#@/components/blog/feed/BlogSectionIcons";
import { BlogPostsStory } from "#@/components/blog/feed/BlogPostsStory";
import { Link } from "#@/util";
import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";

/** Position of the story shown as a wide banner between the rows. */
const BANNER_INDEX = 3;

/** Newest posts of every category, skipping the ones already in the hero. */
const BlogPostsLatest = () => {
  const { t } = useTranslation();
  const { data } = useBlogPosts({
    limit: BLOG_LATEST_POSTS_LIMIT,
    offset: BLOG_FEATURED_POSTS_LIMIT,
  });

  if (!data?.data.length) return null;

  return (
    <section className="w-full min-w-0">
      <BlogPostsSectionHeader
        title={t("blog.sections.latest")}
        icon={BlogLatestIcon}
      />
      <ul className="flex flex-col gap-7">
        {data.data.map((post, i) => (
          <li key={post.id}>
            {i === BANNER_INDEX ? (
              <BlogPostsFeatureBanner post={post} />
            ) : (
              <BlogPostsStory post={post} />
            )}
          </li>
        ))}
      </ul>
      <div className="flex justify-center pt-4">
        <Link href="/blog/archive" className="min-h-min">
          <Button component="span" variant="default" radius="xl">
            {t("blog.buttons.seeMore")}
          </Button>
        </Link>
      </div>
    </section>
  );
};

export { BlogPostsLatest };
