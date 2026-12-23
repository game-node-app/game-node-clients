import { BlogPostDate, UserAvatarGroup } from "#@/components";
import { useBlogCategories } from "#@/components/blog/hooks/useBlogCategories";
import {
  BLOG_BLEED_INSET_CLASS,
  BLOG_CHAMFER_CLASS,
  BLOG_CONTAINER_CLASS,
} from "#@/components/blog/constants";
import { cn, Link } from "#@/util";
import { ActionIcon, Badge, Box, Image, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { BlogArticleDto } from "@repo/wrapper/server";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useEffect, useState } from "react";

interface Props {
  posts: BlogArticleDto[];
}

const SLIDE_MS = 6000;

/**
 * Featured carousel in a cut-corner frame: the headline sits at the bottom left and the slide
 * thumbnails at the bottom right, over a faded, edge-to-edge copy of the cover. It advances on
 * its own,
 * except under the pointer, with focus inside or when the reader asks for less motion.
 */
const BlogPostFeaturedCard = ({ posts }: Props) => {
  const { t } = useTranslation();
  const categories = useBlogCategories();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = posts.length;
  const current = index % count;
  const post = posts[current];

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [paused, count, index]);

  const tag = post.tags[0];
  const arrowClass =
    "bg-[color-mix(in_srgb,var(--gn-media-scrim)_60%,transparent)] text-[var(--gn-media-text)]";

  const covers = (className: string) =>
    // All covers stay mounted and cross-fade, so changing slides never flashes.
    posts.map((item, i) => (
      <Image
        key={item.id}
        src={item.cover.url}
        alt={i === current ? item.cover.alt : ""}
        aria-hidden={i !== current}
        className={cn(
          "!absolute inset-0 !w-full !h-full object-cover transition-opacity duration-700 motion-reduce:transition-none",
          className,
          i !== current && "!opacity-0",
        )}
      />
    ));

  return (
    <Box
      className="relative w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Backdrop: the same cover, dimmed, fading into the page. */}
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        {covers("scale-110 blur-md")}
        <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--gn-media-scrim)_70%,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-body to-transparent" />
      </div>
      <div className={BLOG_BLEED_INSET_CLASS}>
        <div className={cn(BLOG_CONTAINER_CLASS, "relative px-4 pb-8 pt-4")}>
          <div
            className={cn(
              "bg-[color-mix(in_srgb,var(--gn-media-text)_35%,transparent)] p-px",
              BLOG_CHAMFER_CLASS,
            )}
          >
            <div
              className={cn(
                "relative flex min-h-[30rem] flex-col justify-end gap-6 overflow-hidden bg-paper-1 p-5 text-[var(--gn-media-text)] lg:min-h-[34rem] lg:flex-row lg:items-end lg:justify-between lg:p-10",
                BLOG_CHAMFER_CLASS,
              )}
            >
              {covers("")}
              <div className="absolute inset-0 bg-gradient-to-r from-[var(--gn-media-scrim)] via-[color-mix(in_srgb,var(--gn-media-scrim)_55%,transparent)] to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--gn-media-scrim)_75%,transparent)] to-transparent" />
              <div className="relative flex min-w-0 flex-col pt-24 lg:flex-1 lg:pt-0">
                {tag && (
                  <Badge radius="sm" className="mb-4 self-start">
                    {categories.find(({ id }) => id === tag.id)?.title ??
                      tag.name}
                  </Badge>
                )}
                <Link
                  href={`/blog/post/${post.id}`}
                  className="after:absolute after:inset-0 after:content-['']"
                >
                  <Title
                    order={2}
                    lineClamp={4}
                    className="max-w-2xl text-3xl lg:text-4xl !leading-[1.15] [text-wrap:balance] font-extrabold text-[var(--gn-media-text)] [overflow-wrap:anywhere]"
                  >
                    {post.title}
                  </Title>
                </Link>
                <Text
                  lineClamp={2}
                  className="mt-4 max-w-xl text-base leading-relaxed"
                >
                  {post.excerpt}
                </Text>
                <div className="mt-5 flex max-w-xl items-center gap-4 border-t border-solid border-[color-mix(in_srgb,var(--gn-media-text)_30%,transparent)] pt-4">
                  <Box className="relative z-10 min-w-0 max-w-48">
                    <UserAvatarGroup
                      avatarProps={{ size: "sm" }}
                      textProps={{ className: "text-[var(--gn-media-text)]" }}
                      userId={post.profileUserId}
                    />
                  </Box>
                  <BlogPostDate
                    publishedAt={post.publishedAt}
                    c="var(--gn-media-text)"
                    className="shrink-0"
                  />
                </div>
              </div>
              {count > 1 && (
                <div className="relative flex max-w-full shrink-0 items-center gap-2">
                  <ActionIcon
                    variant="transparent"
                    radius="xl"
                    size="lg"
                    className={arrowClass}
                    aria-label={t("blog.buttons.previous")}
                    onClick={() => setIndex((current + count - 1) % count)}
                  >
                    <IconChevronLeft size={18} />
                  </ActionIcon>
                  <ul className="flex min-w-0 gap-2">
                    {posts.map((item, i) => (
                      <li key={item.id} className="min-w-0">
                        <button
                          type="button"
                          aria-label={item.title}
                          aria-current={i === current}
                          onClick={() => setIndex(i)}
                          className={cn(
                            "block aspect-[16/10] w-20 max-w-full cursor-pointer overflow-hidden rounded-md border-2 border-solid bg-transparent p-0 transition-opacity focus-visible:outline-2 focus-visible:outline-brand-5",
                            i === current
                              ? "border-brand-5 opacity-100"
                              : "border-transparent opacity-60 hover:opacity-100",
                          )}
                        >
                          <Image
                            src={item.cover.url}
                            alt=""
                            className="!h-full !w-full object-cover"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <ActionIcon
                    variant="transparent"
                    radius="xl"
                    size="lg"
                    className={arrowClass}
                    aria-label={t("blog.buttons.next")}
                    onClick={() => setIndex((current + 1) % count)}
                  >
                    <IconChevronRight size={18} />
                  </ActionIcon>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Box>
  );
};

export { BlogPostFeaturedCard };
