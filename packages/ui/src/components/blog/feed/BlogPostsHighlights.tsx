import { BLOG_HIGHLIGHTS_POSTS_LIMIT, useBlogPosts } from "#@/components";
import { BlogPostsSectionHeader } from "#@/components/blog/feed/BlogPostsSectionHeader";
import { BlogHighlightsIcon } from "#@/components/blog/feed/BlogSectionIcons";
import { BlogPostsStory } from "#@/components/blog/feed/BlogPostsStory";
import { BLOG_CHAMFER_CLASS } from "#@/components/blog/constants";
import { cn } from "#@/util";
import { Button, Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconArticle,
  IconDeviceGamepad2,
  IconHash,
  IconNews,
} from "@tabler/icons-react";
import { useState } from "react";

const tabIcons: Record<string, typeof IconHash> = {
  article: IconArticle,
  gamenode: IconDeviceGamepad2,
  news: IconNews,
};

interface Props {
  tabs: { id: string; title: string }[];
}

/** "More highlights": three equal cover cards for the picked category. */
const BlogPostsHighlights = ({ tabs }: Props) => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string>();
  const tag = tabs.find(({ id }) => id === selected)?.id ?? tabs[0]?.id;
  const { data, isLoading } = useBlogPosts({
    tag,
    limit: BLOG_HIGHLIGHTS_POSTS_LIMIT,
  });

  if (!tag) return null;

  return (
    <section className="w-full">
      <div className="flex flex-col gap-x-6 md:flex-row md:items-start md:justify-between">
        <BlogPostsSectionHeader
          title={t("blog.sections.highlights")}
          icon={BlogHighlightsIcon}
        />
        <div className="mb-5 flex min-w-0 gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map(({ id, title }) => {
            const Icon = tabIcons[id] ?? IconHash;
            return (
              <Button
                key={id}
                radius="sm"
                variant={tag === id ? "filled" : "default"}
                aria-pressed={tag === id}
                leftSection={<Icon size={18} aria-hidden />}
                className="shrink-0 uppercase"
                onClick={() => setSelected(id)}
              >
                {title}
              </Button>
            );
          })}
        </div>
      </div>
      {/* Flex, so a category with fewer than three posts stays left aligned. */}
      <div className="flex flex-col gap-5 md:flex-row md:items-start [&>*]:w-full md:[&>*]:w-[calc((100%-2.5rem)/3)]">
        {isLoading &&
          [0, 1, 2].map((i) => (
            <Skeleton
              key={i}
              className={cn("!h-auto aspect-[16/11]", BLOG_CHAMFER_CLASS)}
            />
          ))}
        {data?.data.map((post) => (
          <BlogPostsStory key={post.id} post={post} variant="tile" />
        ))}
      </div>
    </section>
  );
};

export { BlogPostsHighlights };
