import {
  BLOG_FEATURED_POSTS_LIMIT,
  BLOG_LATEST_POSTS_LIMIT,
  BLOG_REVIEWS_POSTS_LIMIT,
  useBlogPosts,
} from "#@/components";
import { BlogPostsSectionHeader } from "#@/components/blog/feed/BlogPostsSectionHeader";
import { BlogPostsStory } from "#@/components/blog/feed/BlogPostsStory";
import {
  BlogArchiveIcon,
  BlogReviewsIcon,
  type BlogSectionIconProps,
} from "#@/components/blog/feed/BlogSectionIcons";
import { useTranslation } from "@repo/locales";
import { BlogArticleDto } from "@repo/wrapper/server";
import type { ComponentType } from "react";

interface ListProps {
  title: string;
  href: string;
  icon: ComponentType<BlogSectionIconProps>;
  posts?: BlogArticleDto[];
}

const SidebarList = ({ title, href, icon, posts }: ListProps) => {
  if (!posts?.length) return null;

  return (
    <aside className="min-w-0">
      <BlogPostsSectionHeader title={title} href={href} icon={icon} />
      <ul className="flex flex-col gap-6">
        {posts.map((post) => (
          <li key={post.id}>
            <BlogPostsStory post={post} variant="compact" showScore />
          </li>
        ))}
      </ul>
    </aside>
  );
};

/** Older stories, past the ones the hero and the news list already show. */
const FromArchive = () => {
  const { t } = useTranslation();
  const { data } = useBlogPosts({
    limit: BLOG_REVIEWS_POSTS_LIMIT,
    offset: BLOG_FEATURED_POSTS_LIMIT + BLOG_LATEST_POSTS_LIMIT,
  });

  return (
    <SidebarList
      title={t("blog.sections.fromArchive")}
      href="/blog/archive"
      icon={BlogArchiveIcon}
      posts={data?.data}
    />
  );
};

/**
 * Sidebar of recent reviews with their scores. While no review is published it lists older
 * stories instead, so the column is never empty.
 */
const BlogPostsReviews = () => {
  const { t } = useTranslation();
  const { data } = useBlogPosts({
    tag: "review",
    limit: BLOG_REVIEWS_POSTS_LIMIT,
  });

  if (data && !data.data.length) return <FromArchive />;

  return (
    <SidebarList
      title={t("blog.nav.reviews")}
      href="/blog/archive?tag=review"
      icon={BlogReviewsIcon}
      posts={data?.data}
    />
  );
};

export { BlogPostsReviews };
