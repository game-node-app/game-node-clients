import React from "react";
import { Stack } from "@mantine/core";
import {
  BLOG_CATEGORY_POSTS_LIMIT,
  BLOG_FEATURED_POSTS_LIMIT,
  BLOG_HIGHLIGHTS_POSTS_LIMIT,
  BLOG_REVIEWS_POSTS_LIMIT,
  BLOG_LATEST_POSTS_LIMIT,
  BlogPostsFeed,
  BlogPostsLayout,
  blogPostsOptions,
  pickBlogHomeCategories,
  blogTagsOptions,
} from "@repo/ui";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import { SupportedLanguage, useTranslation } from "@repo/locales";
import type { GetServerSidePropsContext } from "next";
import { OpenGraph } from "../../components/general/OpenGraph";

export const getServerSideProps = async ({
  locale,
}: GetServerSidePropsContext) => {
  const queryClient = new QueryClient();
  const language = (locale ?? "en") as SupportedLanguage;
  const tagsQuery = blogTagsOptions(language);
  const prefetchPosts = (dto: Parameters<typeof blogPostsOptions>[0]) =>
    queryClient.prefetchQuery(blogPostsOptions(dto, language));
  await Promise.all([
    prefetchPosts({ limit: BLOG_FEATURED_POSTS_LIMIT }),
    prefetchPosts({
      limit: BLOG_LATEST_POSTS_LIMIT,
      offset: BLOG_FEATURED_POSTS_LIMIT,
    }),
    prefetchPosts({ tag: "review", limit: BLOG_REVIEWS_POSTS_LIMIT }),
    queryClient.prefetchQuery(tagsQuery).then(() => {
      const { tabs, columns } = pickBlogHomeCategories(
        (queryClient.getQueryData(tagsQuery.queryKey) ?? []).map(
          ({ id }) => id,
        ),
      );
      return Promise.all([
        // Only the first tab is open on arrival.
        ...tabs
          .slice(0, 1)
          .map((tag) =>
            prefetchPosts({ tag, limit: BLOG_HIGHLIGHTS_POSTS_LIMIT }),
          ),
        ...columns.map((tag) =>
          prefetchPosts({ tag, limit: BLOG_CATEGORY_POSTS_LIMIT }),
        ),
      ]);
    }),
  ]);

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
    },
  };
};

const BlogLandingPage = () => {
  const { t } = useTranslation();
  return (
    <Stack className="w-full">
      <OpenGraph
        title={t("seo.blog.title")}
        description={t("seo.blog.description")}
      />
      <BlogPostsLayout title={t("navigation.blog")} bleed>
        <BlogPostsFeed />
      </BlogPostsLayout>
    </Stack>
  );
};

export default BlogLandingPage;
