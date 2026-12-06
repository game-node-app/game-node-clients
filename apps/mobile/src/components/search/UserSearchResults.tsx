import CenteredErrorMessage from "@/components/general/CenteredErrorMessage";
import { getErrorMessage } from "@/util/getErrorMessage";
import { Center, Divider, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CenteredLoading, useSearchUsers, UserAvatarGroup } from "@repo/ui";

/** The server only matches from 3 characters, so shorter queries stay on the hint. */
export const USER_SEARCH_MIN_LENGTH = 3;

interface Props {
  query: string;
}

/**
 * Users matching the (already debounced) query. Each row links to the profile
 * through `UserAvatarGroup`.
 */
const UserSearchResults = ({ query }: Props) => {
  const { t } = useTranslation();
  const isQueryEnabled = query.length >= USER_SEARCH_MIN_LENGTH;

  const { data, isLoading, isError, error } = useSearchUsers(
    { query, limit: 20 },
    isQueryEnabled,
  );

  if (!isQueryEnabled) {
    return (
      <Center>
        <Text>{t("mobile.search.startTyping")}</Text>
      </Center>
    );
  }

  if (isError) {
    return <CenteredErrorMessage message={getErrorMessage(error)} />;
  }

  if (isLoading) {
    return <CenteredLoading />;
  }

  const users = (data?.data?.items ?? []).filter((user) => !!user.userId);

  if (users.length === 0) {
    return (
      <Center>
        <Text>{t("profile.search.noUsersFound")}</Text>
      </Center>
    );
  }

  return (
    <Stack className={"w-full"} gap={0} data-testid={"user-search-results"}>
      {users.map((user, index) => (
        <div key={user.userId} className={"w-full"}>
          {index > 0 && <Divider />}
          <div className={"py-3"}>
            <UserAvatarGroup
              userId={user.userId!}
              avatarProps={{ size: "lg" }}
              groupProps={{ gap: "md" }}
            />
          </div>
        </div>
      ))}
    </Stack>
  );
};

export { UserSearchResults };
