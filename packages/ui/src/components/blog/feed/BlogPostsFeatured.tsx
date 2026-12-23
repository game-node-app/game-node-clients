import {
  BLOG_FEATURED_POSTS_LIMIT,
  CenteredErrorMessage,
  CenteredLoading,
  useBlogPosts,
} from "#@/components";
import { BLOG_BLEED_CLASS } from "#@/components/blog/constants";
import { BlogPostFeaturedCard } from "#@/components/blog/card/BlogPostFeaturedCard.tsx";
import { getErrorMessage } from "#@/util";
import { Button, Text } from "@mantine/core";

import { useTranslation } from "@repo/locales";

/** Front page: the four latest posts as a featured carousel. */
const BlogPostsFeatured = () => {
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = useBlogPosts({
    limit: BLOG_FEATURED_POSTS_LIMIT,
  });

  if (isLoading) {
    return <CenteredLoading />;
  }
  if (error && !data) {
    return (
      <>
        <CenteredErrorMessage message={getErrorMessage(error)} />
        <Button onClick={() => refetch()}>{t("blog.read.retry")}</Button>
      </>
    );
  }

  const posts = data?.data ?? [];
  if (!posts.length) return <Text>{t("blog.list.empty")}</Text>;

  return (
    <div className={BLOG_BLEED_CLASS}>
      <BlogPostFeaturedCard posts={posts} />
    </div>
  );
};

export { BlogPostsFeatured };
