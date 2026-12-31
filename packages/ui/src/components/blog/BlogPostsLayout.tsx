import { BlogPostsNavHeader } from "#@/components";
import { TitleBlogIcon } from "#@/components/general/icons/title/TitleBlogIcon";
import { Group, Stack, Title } from "@mantine/core";
import { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  /** Page heading above the category tabs; omit where the app bar already shows one. */
  title?: string;
}

const BlogPostsLayout = ({ title, children }: Props) => {
  return (
    <Stack className={"w-full"}>
      {title && (
        <Group gap={10} wrap={"nowrap"} align={"center"}>
          <TitleBlogIcon size={32} />
          <Title order={1} className="text-foreground text-3xl font-extrabold">
            {title}
          </Title>
        </Group>
      )}
      <BlogPostsNavHeader />
      {children}
    </Stack>
  );
};

export { BlogPostsLayout };
