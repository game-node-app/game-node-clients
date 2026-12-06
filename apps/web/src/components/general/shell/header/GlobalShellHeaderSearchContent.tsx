import { Box, Divider, Stack } from "@mantine/core";
import {
  GameListItem,
  GameView,
  getGamePlatformInfo,
  SearchGame,
  UserAvatarGroup,
} from "@repo/ui";
import type { users_UserDto } from "@repo/wrapper/search";

interface Props {
  games: SearchGame[];
  isLoadingGames: boolean;
  users: users_UserDto[];
}

const GlobalShellHeaderSearchContent = ({
  games,
  isLoadingGames,
  users,
}: Props) => {
  const renderedGames = games.map((game) => {
    getGamePlatformInfo(game);

    return (
      <Box className={"w-full h-full"} key={game.id}>
        <GameListItem game={game} />
        {/*<Group className={"w-full flex-nowrap items-start"}>*/}
        {/*  <Box className={"w-20 lg:w-24 min-w-20 lg:min-w-24"}>*/}
        {/*    <GameFigureImage game={game} />*/}
        {/*  </Box>*/}
        {/*  <Stack justify={"start"} h={"100%"}>*/}
        {/*    <Text fz={"sm"}>{game.name}</Text>*/}
        {/*    <Text fz={"xs"} c={"dimmed"}>*/}
        {/*      {platformsAbbreviations?.join(", ")}*/}
        {/*    </Text>*/}
        {/*  </Stack>*/}
        {/*</Group>*/}
        <Divider className={"mt-1"} />
      </Box>
    );
  });

  // UserAvatarGroup already links to the profile, so no outer link (nested anchors are invalid HTML).
  const renderedUsers = users
    .filter((user) => !!user.userId)
    .map((user) => (
      <Box className={"w-full h-full"} key={user.userId}>
        <UserAvatarGroup
          groupProps={{
            gap: "md",
          }}
          avatarProps={{ size: "lg" }}
          userId={user.userId!}
        />
        <Divider className={"mt-1"} />
      </Box>
    ));

  return (
    <Stack className={"w-full gap-6"}>
      <GameView layout={"list"}>
        {renderedGames}
        <GameView.LoadingSkeletons isVisible={isLoadingGames} />
      </GameView>
      {renderedUsers}
    </Stack>
  );
};

export { GlobalShellHeaderSearchContent };
