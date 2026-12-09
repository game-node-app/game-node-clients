import { useUserProfile } from "#@/components";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { Box, Group, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";

/** Profile of the person who wrote the post, closing the article. */
export function BlogAuthorCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const profileQuery = useUserProfile(userId);
  const profile = profileQuery.data;

  if (!profile) return null;

  return (
    <Box
      component={"section"}
      aria-label={t("blog.labels.aboutAuthor")}
      className="w-full border-t border-line pt-6 mt-4"
    >
      <Text size="xs" fw={600} c="dimmed" className="uppercase tracking-wider">
        {t("blog.labels.aboutAuthor")}
      </Text>
      <Group wrap="nowrap" align="flex-start" gap="md" className="mt-3">
        <Link href={`/profile/${profile.userId}`} className="shrink-0">
          <UserAvatar userId={userId} size="lg" />
        </Link>
        <Stack gap={4} className="min-w-0">
          <Link href={`/profile/${profile.userId}`}>
            <Text fw={700} size="lg" c="var(--gn-text)">
              {profile.username}
            </Text>
          </Link>
          {profile.bio && (
            <Text size="sm" c="dimmed" className="break-words">
              {profile.bio}
            </Text>
          )}
          <Link
            href={`/profile/${profile.userId}`}
            className="text-sm font-semibold text-brand hover:underline"
          >
            {t("blog.buttons.viewAuthorProfile")}
          </Link>
        </Stack>
      </Group>
    </Box>
  );
}
