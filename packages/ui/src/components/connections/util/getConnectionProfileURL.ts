import { UserConnectionDto } from "@repo/wrapper/server";
import { match } from "ts-pattern";
import type = UserConnectionDto.type;

export function getConnectionProfileURL(connection: UserConnectionDto) {
  return match(connection.type)
    .with(
      type.STEAM,
      () => `https://steamcommunity.com/profiles/${connection.sourceUserId}`,
    )
    .with(
      type.PSN,
      () => `https://psnprofiles.com/${connection.sourceUsername}`,
    )
    .with(
      type.XBOX,
      () =>
        `https://www.trueachievements.com/gamer/${connection.sourceUsername}`,
    )
    .with(
      type.EPICGAMES,
      () => `https://store.epicgames.com/u/${connection.sourceUserId}`,
    )
    .with(
      type.RETROACHIEVEMENTS,
      () => `https://retroachievements.org/user/${connection.sourceUsername}`,
    )
    // These providers have no public profile URL mapped here.
    .with(type.NINTENDO, type.GOG, type.AMAZONGAMES, () => undefined)
    .exhaustive();
}
