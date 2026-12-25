import { BlogPostsNavHeader } from "#@/components";
import { Stack, Title } from "@mantine/core";
import { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  /** Page heading above the category tabs; omit where the app bar already shows one. */
  title?: string;
}

const BlogPostsLayout = ({ title, children }: Props) => {
  return (
    <Stack className={"w-full"}>
      {title && (
        <Title order={1} className="text-foreground text-3xl font-extrabold">
          {title}
        </Title>
      )}
      <BlogPostsNavHeader />
      {children}
    </Stack>
  );
};

export { BlogPostsLayout };
