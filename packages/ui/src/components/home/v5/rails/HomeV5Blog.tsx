import { useTranslation } from "@repo/locales";
import { useBlogPosts } from "#@/components/blog/hooks/useBlogPosts";
import { cn, Link } from "#@/util";
import { V5SectionHeader, type V5Layout } from "../shared";
import {
  getHomeV5BlogCategory,
  getHomeV5ReadingMinutes,
  HOME_V5_BLOG_LIMIT,
} from "./blogModel";

export interface HomeV5BlogProps {
  layout: V5Layout;
}

/**
 * "Blog": up to two published posts with cover, title and category · read
 * time, linking to the post. Hidden when there are no posts or the query fails.
 */
export function HomeV5Blog({ layout }: HomeV5BlogProps) {
  const { t } = useTranslation();
  const postsQuery = useBlogPosts({ limit: HOME_V5_BLOG_LIMIT });

  if (postsQuery.isLoading || postsQuery.isError) return null;

  const posts = (postsQuery.data?.data ?? []).slice(0, HOME_V5_BLOG_LIMIT);
  if (posts.length === 0) return null;

  return (
    <section
      aria-label={t("home.v5.rails.blog.title")}
      data-slot="home-v5-blog"
      className={cn(
        "flex flex-col items-start gap-3 overflow-hidden",
        layout === "web" ? "w-[336px] max-w-full" : "w-full",
      )}
    >
      <div aria-hidden className="h-px w-full shrink-0 bg-line" />
      <V5SectionHeader
        title={t("home.v5.rails.blog.title")}
        layout={layout}
        size="rail"
        actions={[
          {
            label: t("home.v5.rails.blog.readMore"),
            href: "/blog",
          },
        ]}
      />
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
            className={
              "flex w-full min-w-0 items-center gap-[10px] overflow-hidden no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            <div
              className={
                "h-[38px] w-[56px] shrink-0 overflow-hidden rounded-sm bg-paper-3"
              }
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
                className={
                  "m-0 line-clamp-2 min-w-0 text-[13px] font-medium text-foreground [overflow-wrap:anywhere]"
                }
              >
                {post.title}
              </p>
              <p className={"m-0 truncate text-[12px] font-normal text-subtle"}>
                {meta}
              </p>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
