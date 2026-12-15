import type { BlogArticleDto } from "@repo/wrapper/server";

/** Maximum posts shown by the Blog rail (Figma). */
export const HOME_V5_BLOG_LIMIT = 2;

/** Average reading speed used when the API does not provide a reading time. */
const WORDS_PER_MINUTE = 200;

/**
 * Estimated reading time in minutes from the post HTML body. Figma shows
 * "Devlog · 4 min"; the API has no reading-time field, so it is derived from
 * the word count.
 */
export function getHomeV5ReadingMinutes(
  html: string | null | undefined,
): number {
  if (!html) return 1;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return 1;
  const words = text.split(" ").length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Category label of the row (first tag name returned by the API). */
export function getHomeV5BlogCategory(
  post: Pick<BlogArticleDto, "tags">,
): string | undefined {
  const name = post.tags?.[0]?.name?.trim();
  return name ? name : undefined;
}
