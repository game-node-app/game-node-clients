import {
  BlogPostCategoryLabel,
  BlogPostDate,
  UserAvatarGroup,
} from "#@/components";
import { Link } from "#@/util";
import { Box, Card, Group, Image, Stack, Text, Title } from "@mantine/core";
import { BlogArticleDto } from "@repo/wrapper/server";

interface Props {
  post: BlogArticleDto;
}

/**
 * Hero banner: text beside the cover from `lg`, cover on top below it. The headline never sits
 * over the image, since covers often carry their own lettering.
 */
const BlogPostFeaturedCard = ({ post }: Props) => {
  const imageUrl = post.cover.url;

  if (imageUrl == undefined) return null;

  return (
    <Card
      radius="lg"
      padding={0}
      className="relative bg-paper-1 w-full transition-colors duration-200 [@media(hover:hover)]:hover:bg-paper-4"
    >
      <Box className="grid grid-cols-1 lg:grid-cols-12">
        <Stack
          gap="sm"
          justify="center"
          className="order-2 min-w-0 p-4 lg:order-1 lg:col-span-5 lg:p-8"
        >
          <BlogPostCategoryLabel tags={post.tags} />
          {/* The title link's ::after covers the whole card, so all of it opens the post. The
            author avatar is a profile link, so it sits above that overlay instead. */}
          <Link
            href={`/blog/post/${post.id}`}
            className={"after:absolute after:inset-0 after:content-['']"}
          >
            <Title
              order={2}
              lineClamp={4}
              className={
                "text-foreground text-2xl lg:text-3xl leading-tight font-extrabold [overflow-wrap:anywhere]"
              }
            >
              {post.title}
            </Title>
          </Link>
          <Text lineClamp={3} size="sm" c="dimmed">
            {post.excerpt}
          </Text>
          <Group className={"mt-2 flex-nowrap gap-3"}>
            <Box className={"relative z-10 min-w-0 max-w-48"}>
              <UserAvatarGroup
                avatarProps={{ size: "sm" }}
                userId={post.profileUserId}
              />
            </Box>
            <BlogPostDate
              publishedAt={post.publishedAt}
              className={"shrink-0"}
            />
          </Group>
        </Stack>
        <Box className="order-1 aspect-[16/9] lg:order-2 lg:col-span-7 relative">
          <Image
            src={imageUrl}
            alt={post.cover.alt}
            className={"!absolute inset-0 !w-full !h-full object-cover"}
          />
        </Box>
      </Box>
    </Card>
  );
};

export { BlogPostFeaturedCard };
