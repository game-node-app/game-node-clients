import { BLOG_CHAMFER_CLASS } from "#@/components/blog/constants";
import { BlogPostCategoryLabel } from "#@/components/blog/BlogPostCategoryLabel";
import { BlogPostDate } from "#@/components/blog/BlogPostDate";
import { cn, Link } from "#@/util";
import { Image, Text, Title } from "@mantine/core";
import { BlogArticleDto } from "@repo/wrapper/server";

/** A story that breaks up the news list: full-width cover with an inner frame around the text. */
const BlogPostsFeatureBanner = ({ post }: { post: BlogArticleDto }) => (
  <article
    className={cn(
      "group relative overflow-hidden rounded-md bg-paper-1 p-4 text-[var(--gn-media-text)] sm:px-10 sm:py-6",
      BLOG_CHAMFER_CLASS,
    )}
  >
    <Image
      src={post.cover.url}
      alt={post.cover.alt}
      loading="lazy"
      className="!absolute inset-0 !h-full !w-full object-cover"
    />
    <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--gn-media-scrim)_65%,transparent)]" />
    <div className="relative flex min-h-56 flex-col justify-end gap-3 border border-solid border-[color-mix(in_srgb,var(--gn-media-text)_30%,transparent)] p-5">
      <BlogPostCategoryLabel
        tags={post.tags}
        className="w-fit rounded-xs bg-[var(--gn-media-scrim)] px-2 py-0.5 uppercase text-[var(--gn-media-text)]"
      />
      <Link
        href={`/blog/post/${post.id}`}
        className="min-h-min after:absolute after:inset-0 after:content-['']"
      >
        <Title
          order={3}
          lineClamp={3}
          className="text-2xl font-extrabold leading-tight text-[var(--gn-media-text)] group-hover:underline"
        >
          {post.title}
        </Title>
      </Link>
      <Text lineClamp={2} size="sm">
        {post.excerpt}
      </Text>
      <BlogPostDate publishedAt={post.publishedAt} c="var(--gn-media-text)" />
    </div>
  </article>
);

export { BlogPostsFeatureBanner };
