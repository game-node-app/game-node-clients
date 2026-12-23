/** Editorial order of the known tags; any other tag follows in the API's order. */
export const BLOG_EDITORIAL_TAGS = ["news", "review", "article", "gamenode"];

/**
 * Which categories the portal home shows where: up to four as "more highlights" tabs and the next
 * three as columns. News and reviews already have their own blocks. Shared with the web SSR
 * prefetch, so both ask for the same posts.
 */
export function pickBlogHomeCategories(ids: string[]) {
  const rank = (id: string) => {
    const index = BLOG_EDITORIAL_TAGS.indexOf(id);
    return index === -1 ? BLOG_EDITORIAL_TAGS.length : index;
  };
  const topics = ids
    .filter((id) => id !== "news" && id !== "review")
    .sort((a, b) => rank(a) - rank(b));
  return { tabs: topics.slice(0, 4), columns: topics.slice(4, 7) };
}
