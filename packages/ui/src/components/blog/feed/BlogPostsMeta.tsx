import { BlogPostDate, UserAvatarGroup } from "#@/components";
import { BlogArticleDto } from "@repo/wrapper/server";

/** Byline under a story: a small square marker, the author and the date. */
const BlogPostsMeta = ({ post }: { post: BlogArticleDto }) => (
  <div className="flex min-w-0 items-center gap-3">
    <span aria-hidden className="size-2 shrink-0 bg-brand-5" />
    {/* Above the story's stretched link, so the profile stays clickable. */}
    <div className="relative z-10 min-w-0">
      <UserAvatarGroup
        avatarProps={{ size: "xs" }}
        textProps={{ size: "sm" }}
        userId={post.profileUserId}
      />
    </div>
    <BlogPostDate publishedAt={post.publishedAt} className="shrink-0" />
  </div>
);

export { BlogPostsMeta };
