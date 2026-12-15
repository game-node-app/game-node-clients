import { useTranslation } from "@repo/locales";
import { useBlogPosts } from "#@/components/blog/hooks/useBlogPosts";
import { cn, Link } from "#@/util";
import {
  useV5WideTier,
  V5_SECTION_CONTENT_GAP,
  V5SectionHeader,
  V5_WIDE_LIMITS,
  type V5Layout,
} from "../shared";
import {
  getHomeV5BlogCategory,
  getHomeV5ReadingMinutes,
  HOME_V5_BLOG_LIMIT,
} from "./blogModel";

export interface HomeV5BlogProps {
  layout: V5Layout;
  /**
   * `rail` (default) is the compact list of the side column; `main` is a
   * main-column section with both posts side by side and larger covers.
   */
  placement?: "rail" | "main";
}

/** Static grid classes per main-column post count. */
function getMainBlogGridClass(columns: number): string {
  if (columns >= 4) return "md:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4";
  if (columns === 3) return "md:grid-cols-2 2xl:grid-cols-3";
  return "md:grid-cols-2";
}

/**
 * "Blog": published posts with cover, title and category · read time, linking
 * to the post. The main column adds posts and columns on wider screens; the
 * rail and mobile keep two. Hidden when there are no posts or the query fails.
 */
export function HomeV5Blog({ layout, placement = "rail" }: HomeV5BlogProps) {
  const { t } = useTranslation();
  const wideTier = useV5WideTier();
  const main = placement === "main";
  const wideMain = main && layout === "web";
  const limit = wideMain
    ? V5_WIDE_LIMITS[wideTier].blogPosts
    : HOME_V5_BLOG_LIMIT;
  const postsQuery = useBlogPosts({ limit });

  if (postsQuery.isLoading || postsQuery.isError) return null;

  const posts = (postsQuery.data?.data ?? []).slice(0, limit);
  if (posts.length === 0) return null;

  const columns = wideMain ? Math.max(2, Math.min(posts.length, limit)) : 2;
  const divider = <div aria-hidden className="h-px w-full shrink-0 bg-line" />;

  return (
    <section
      aria-label={t("home.v5.rails.blog.title")}
      data-slot="home-v5-blog"
      className={cn(
        "flex flex-col items-start overflow-hidden",
        main ? V5_SECTION_CONTENT_GAP[layout] : "gap-3",
        layout === "web" && !main ? "w-full lg:w-[336px]" : "w-full",
      )}
    >
      {!main && divider}
      <V5SectionHeader
        title={t("home.v5.rails.blog.title")}
        layout={layout}
        size={main ? "section" : "rail"}
        actions={[
          {
            label: t("home.v5.rails.blog.readMore"),
            href: "/blog",
          },
        ]}
      />
      {main && divider}
      <div
        data-slot="home-v5-blog-grid"
        className={cn(
          "grid w-full grid-cols-1",
          main ? `gap-x-9 gap-y-7 ${getMainBlogGridClass(columns)}` : "gap-3",
        )}
      >
        {posts.map((post) => {
          const category = getHomeV5BlogCategory(post);
          const minutes = getHomeV5ReadingMinutes(post.content);
          const meta = [
            category,
            t("home.v5.rails.blog.readingMinutes", { count: minutes }),
          ]
            .filter(Boolean)
            .join(" · ");

          return (
            <Link
              key={post.id}
              href={`/blog/post/${post.id}`}
              data-slot="home-v5-blog-row"
              className={cn(
                main ? "gap-3.5" : "gap-[10px]",
                "flex w-full min-w-0 items-center overflow-hidden no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              )}
            >
              <div
                className={cn(
                  main
                    ? "h-[90px] w-[160px] rounded-md"
                    : "h-[38px] w-[56px] rounded-sm",
                  "shrink-0 overflow-hidden bg-paper-3",
                )}
              >
                {post.cover?.url ? (
                  <img
                    src={post.cover.url}
                    alt={post.cover.alt ?? ""}
                    loading={"lazy"}
                    decoding={"async"}
                    className={"h-full w-full object-cover"}
                  />
                ) : null}
              </div>
              <div
                className={
                  "flex min-w-0 flex-1 flex-col items-start gap-0.5 leading-[1.42]"
                }
              >
                <p
                  className={cn(
                    main
                      ? "line-clamp-3 text-[15px] font-semibold"
                      : "line-clamp-2 text-[13px] font-medium",
                    "m-0 min-w-0 text-foreground [overflow-wrap:anywhere]",
                  )}
                >
                  {post.title}
                </p>
                <p
                  className={"m-0 truncate text-[12px] font-normal text-subtle"}
                >
                  {meta}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
