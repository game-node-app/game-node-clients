import type { PropsWithChildren } from "react";
import { Button, Flex, Group, Stack, Text } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { BlogPostCardSkeleton } from "#@/components/blog/card/BlogPostCardSkeleton";
import { Link } from "#@/util";

/** Carousel layout, shared so the skeleton always matches it. */
export const RECENT_BLOG_POSTS_LAYOUT = {
  slideSize: { base: "100%", lg: "35%", "2xl": "25%" },
  slideGap: "xs",
};

/** Heading and links around the recent posts, loaded or not. */
const RecentBlogPostsSection = ({ children }: PropsWithChildren) => {
  const { t } = useTranslation();

  return (
    <Stack component="section" className="w-full gap-2">
      <Group justify="space-between" wrap="nowrap">
        <Text component="h2" fw={600}>
          {t("blog.recentPosts")}
        </Text>
        <Link
          href="/blog"
          className="hidden min-h-9 shrink-0 items-center gap-1.5 rounded-md text-sm font-medium text-dimmed transition-colors hover:text-foreground md:inline-flex"
        >
          {t("blog.buttons.browseBlog")}
          <IconArrowRight aria-hidden size={16} />
        </Link>
      </Group>
      {children}
      <Link href="/blog" className="w-full min-h-min md:hidden">
        <Button
          component={"span"}
          variant={"light"}
          radius={"xl"}
          size={"md"}
          fullWidth
          rightSection={<IconArrowRight size={18} />}
        >
          {t("blog.buttons.seeMore")}
        </Button>
      </Link>
    </Stack>
  );
};

/** Stands in for `RecentBlogPostsCarousel` without loading its chunk. */
const RecentBlogPostsSkeleton = () => (
  <RecentBlogPostsSection>
    <Flex
      gap={RECENT_BLOG_POSTS_LAYOUT.slideGap}
      className="overflow-hidden"
      aria-hidden="true"
    >
      {[0, 1, 2, 3].map((index) => (
        <Flex
          key={index}
          w={RECENT_BLOG_POSTS_LAYOUT.slideSize}
          className="shrink-0"
        >
          <BlogPostCardSkeleton />
        </Flex>
      ))}
    </Flex>
  </RecentBlogPostsSection>
);

export { RecentBlogPostsSection, RecentBlogPostsSkeleton };
