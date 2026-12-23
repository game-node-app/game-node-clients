import { BLOG_CHAMFER_CLASS } from "#@/components/blog/constants";
import { BlogPostCategoryLabel } from "#@/components/blog/BlogPostCategoryLabel";
import { BlogPostDate } from "#@/components/blog/BlogPostDate";
import { BlogPostsMeta } from "#@/components/blog/feed/BlogPostsMeta";
import { cn, Link } from "#@/util";
import { Image, Text, Title } from "@mantine/core";
import { BlogArticleDto } from "@repo/wrapper/server";
import { IconStarFilled } from "@tabler/icons-react";

interface Props {
  post: BlogArticleDto;
  /**
   * `tile`: headline over the cover, byline under it. `row`: large thumbnail, headline and
   * byline. `compact`: small thumbnail beside the headline.
   */
  variant?: "tile" | "row" | "compact";
  /** Off where the section heading already names the category. */
  showCategory?: boolean;
  /** Show the review score on the cover. */
  showScore?: boolean;
}

const linkClass = "min-h-min after:absolute after:inset-0 after:content-['']";

/** One story on the portal home. The whole story opens the post. */
const BlogPostsStory = ({
  post,
  variant = "row",
  showCategory = true,
  showScore = false,
}: Props) => {
  const tile = variant === "tile";
  const compact = variant === "compact";

  const cover = (
    <Image
      src={post.cover.url}
      alt={post.cover.alt}
      loading="lazy"
      className="!h-full !w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
    />
  );
  const category = showCategory && (
    <BlogPostCategoryLabel
      tags={post.tags}
      className={cn(
        "uppercase",
        tile
          ? "w-fit rounded-xs bg-[var(--gn-media-scrim)] px-2 py-0.5 text-[var(--gn-media-text)]"
          : "text-brand-5",
      )}
    />
  );
  const title = (
    <Link href={`/blog/post/${post.id}`} className={linkClass}>
      <Title
        order={3}
        lineClamp={3}
        className={cn(
          "font-extrabold leading-snug group-hover:underline [overflow-wrap:anywhere]",
          tile ? "text-[var(--gn-media-text)]" : "text-foreground",
          compact ? "text-base" : "text-lg lg:text-xl",
        )}
      >
        {post.title}
      </Title>
    </Link>
  );
  const shell =
    "group min-w-0 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-brand-5";

  if (tile) {
    return (
      <article className={cn(shell, "flex flex-col gap-2")}>
        <div
          className={cn(
            "relative flex aspect-[16/11] flex-col justify-end overflow-hidden rounded-md bg-paper-1",
            BLOG_CHAMFER_CLASS,
          )}
        >
          <div className="absolute inset-0">{cover}</div>
          <div className="relative flex flex-col gap-1.5 bg-gradient-to-t from-[var(--gn-media-scrim)] via-[color-mix(in_srgb,var(--gn-media-scrim)_80%,transparent)] to-transparent p-4 pt-14">
            {category}
            {title}
          </div>
        </div>
        <BlogPostsMeta post={post} />
      </article>
    );
  }

  return (
    <article className={cn(shell, "relative flex items-start gap-4 sm:gap-5")}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-md bg-paper-1 aspect-[16/10]",
          BLOG_CHAMFER_CLASS,
          compact ? "w-32" : "w-32 sm:w-60",
        )}
      >
        {cover}
        {showScore && post.review && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-xs bg-accent px-1.5 py-0.5 text-sm font-extrabold text-accent-contrast">
            <IconStarFilled size={12} aria-hidden />
            {post.review.rating}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {category}
        {title}
        {compact ? (
          <BlogPostDate publishedAt={post.publishedAt} />
        ) : (
          <>
            <Text lineClamp={2} size="sm" c="dimmed" className="max-sm:hidden">
              {post.excerpt}
            </Text>
            <div className="mt-1 border-t border-line pt-2">
              <BlogPostsMeta post={post} />
            </div>
          </>
        )}
      </div>
    </article>
  );
};

export { BlogPostsStory };
