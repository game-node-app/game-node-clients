import React, { useCallback } from "react";
import { Carousel } from "@mantine/carousel";
import { Button, Text } from "@mantine/core";
import {
  BlogPostCard,
  BlogPostCardSkeleton,
  useBlogPosts,
  useOnMobile,
} from "#@/components";
import { useTranslation } from "@repo/locales";
import {
  RECENT_BLOG_POSTS_LAYOUT,
  RecentBlogPostsSection,
} from "./RecentBlogPostsSection";

const buildSkeletons = () => {
  const skeletons: React.ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    skeletons.push(
      <Carousel.Slide key={i}>
        <BlogPostCardSkeleton />
      </Carousel.Slide>,
    );
  }

  return skeletons;
};

const RecentBlogPostsCarousel = () => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();

  const { data, isLoading, error, refetch } = useBlogPosts({
    limit: 6,
  });

  const buildSlides = useCallback(() => {
    if (isLoading) {
      return buildSkeletons();
    }

    return data?.data.map((blogPost) => {
      return (
        <Carousel.Slide key={blogPost.id}>
          <BlogPostCard post={blogPost} blogRoutePrefix="/blog" />
        </Carousel.Slide>
      );
    });
  }, [data?.data, isLoading]);

  return (
    <RecentBlogPostsSection>
      {error && (
        <Button onClick={() => refetch()}>
          {t("blog.read.error")} {t("blog.read.retry")}
        </Button>
      )}
      {data?.data.length === 0 && <Text>{t("blog.list.empty")}</Text>}
      <Carousel
        slideSize={RECENT_BLOG_POSTS_LAYOUT.slideSize}
        emblaOptions={{
          dragFree: true,
          align: "start",
        }}
        slideGap={RECENT_BLOG_POSTS_LAYOUT.slideGap}
        withIndicators={false}
        withControls={!onMobile}
      >
        {buildSlides()}
      </Carousel>
    </RecentBlogPostsSection>
  );
};

export { RecentBlogPostsCarousel };
