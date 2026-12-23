import { BlogPostsNavHeader } from "#@/components";
import { BLOG_CONTAINER_CLASS } from "#@/components/blog/constants";
import { Stack } from "@mantine/core";
import { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  /** Page heading for screen readers and search engines; the category bar stands in for it visually. */
  title?: string;
  /** The page lays out its own width, to run sections from edge to edge. */
  bleed?: boolean;
}

const BlogPostsLayout = ({ title, bleed = false, children }: Props) => (
  <Stack className={"w-full"} gap={bleed ? 0 : undefined}>
    {title && <h1 className="sr-only">{title}</h1>}
    <BlogPostsNavHeader />
    {bleed ? children : <div className={BLOG_CONTAINER_CLASS}>{children}</div>}
  </Stack>
);

export { BlogPostsLayout };
