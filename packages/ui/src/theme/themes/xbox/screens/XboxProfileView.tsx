import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useFavoriteCollectionEntriesForUserId } from "#@/components/collection/collection-entry/hooks/useFavoriteCollectionEntriesForUserId";
import { toLibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { useGames } from "#@/components/game/hooks/useGames";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useIsLibraryHidden } from "#@/components/library/hooks/useIsLibraryHidden";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { ProfileAvatarSectionButtons } from "#@/components/profile/view/ProfileAvatarSectionButtons";
import { ProfileFeaturedAchievements } from "#@/components/profile/view/ProfileFeaturedAchievements";
import { ProfileFollowInfo } from "#@/components/profile/view/ProfileFollowInfo";
import { ProfileUserInfoConnections } from "#@/components/profile/view/ProfileUserInfoConnections";
import type { ProfileUserInfoWithBannerProps } from "#@/components/profile/view/ProfileUserInfoWithBanner";
import { ProfileVideo } from "#@/components/profile/view/ProfileVideo";
import { useSettingsModalState } from "#@/components/settings/hooks/useSettingsModalState";
import { SupporterAvatarFrame } from "#@/components/supporter/perks/SupporterAvatarFrame";
import { SupporterBadge } from "#@/components/supporter/perks/SupporterBadge";
import { SupporterPresenceChip } from "#@/components/supporter/perks/SupporterPresenceChip";
import { SupporterTitle } from "#@/components/supporter/perks/SupporterTitle";
import { getActiveSupporterPerks } from "#@/components/supporter/perks/supporterPerks";
import { useUserLevel } from "#@/components/user-level/hooks/useUserLevel";
import { UserRoleBadge } from "#@/components/user-role/UserRoleBadge";
import { useRouter } from "#@/util/link";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { Button, Text, Title } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import { FollowInfoRequestDto } from "@repo/wrapper/server";
import { IconPhoto } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { XboxProfileSideSlot } from "./XboxProfileSideSlot";
import { XboxProfileFavorites } from "./XboxProfileFavorites";
import { XboxProfileStats } from "./XboxProfileStats";
import classes from "./XboxProfileView.module.css";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

/** Width from which the profile splits into three columns. */
const THREE_COLUMNS_MIN_WIDTH = 1100;

/**
 * Xbox profile as a console stage. The player's own cover (capture, banner or
 * video) fills it first; picking a favorite tile swaps in that game's art.
 * The art dissolves into the page and carries the name, level, follow counts
 * and actions. On wide screens bio, accounts and the section menu form a left rail, the cover and the content the middle,
 * and numbers, favorites and achievements a right column; narrow screens stack
 * them. Inside a tab the cover gets shorter and the right column leaves, so the
 * panel takes its room.
 *
 * The default `ProfileStatsSimpleOverview` has no caller, so the numbers are
 * rendered here, and hidden whenever `useIsLibraryHidden` says the viewer
 * cannot see the library, as are the favorites.
 */
const XboxProfileView = ({
  userId,
  navigation,
  children,
}: ProfileUserInfoWithBannerProps) => {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const settings = useSettingsModalState();
  const router = useRouter();
  const isOwner = useUserId() === userId;
  const profileQuery = useUserProfile(userId);
  const levelQuery = useUserLevel(userId);
  const profile = profileQuery.data;
  const { isHidden } = useIsLibraryHidden(userId, profile);
  const activeTab = router.query.get("tab");
  const isOverview = activeTab == null || activeTab === "main";
  // The other tabs show neither the favorites nor their art.
  const favoritesUserId =
    isOverview && profile && !isHidden ? userId : undefined;
  const favorites = useFavoriteCollectionEntriesForUserId(
    favoritesUserId,
    0,
    10,
  );
  const favoriteEntries = favorites.data?.data;
  const favoriteGames = useGames(
    {
      gameIds: favoriteEntries?.map((entry) => entry.gameId),
      relations: { cover: true, artworks: true, screenshots: true },
    },
    false,
    { ownerUserId: userId },
  );
  // null shows the player's own cover
  const [pickedId, setPickedId] = useState<number | null>(null);
  // measured rather than a media query: the mobile shell can be narrower than
  // the window
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [isWide, setIsWide] = useState(false);
  const [sideSlot, setSideSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      setIsWide(entry.contentRect.width >= THREE_COLUMNS_MIN_WIDTH),
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [root]);

  if (profileQuery.isLoading && !profile) {
    return <PageSkeleton />;
  }

  if (!profile) {
    return <CenteredErrorMessage message={t("profile.messages.fetchFailed")} />;
  }

  const perks = getActiveSupporterPerks(profile);
  const level = levelQuery.data;
  const currentLevelExp = level?.currentLevelExp ?? 0;
  const levelUpExpCost = level?.levelUpExpCost ?? 0;
  const xp =
    levelUpExpCost > 0
      ? Math.round((currentLevelExp / levelUpExpCost) * 100)
      : 0;
  const bannerSrc = profile.banner
    ? getS3StoredUpload(
        `${profile.banner.filename}.${profile.banner.extension}`,
      )
    : undefined;
  const coverCapture = !profile.bannerVideo ? profile.coverCapture : null;
  const coverCaptureUrl = getCaptureImageUrl(coverCapture?.imageUrl);
  const joined = profile.createdAt ? new Date(profile.createdAt) : null;
  const memberSince =
    joined && Number.isFinite(joined.getTime())
      ? new Intl.DateTimeFormat(language, {
          dateStyle: "medium",
          timeZone: "UTC",
        }).format(joined)
      : null;
  const avatar = (
    <UserAvatar
      userId={userId}
      profile={profile}
      alt={profile.username}
      className={classes.gamerpic}
    />
  );
  const gamesById = new Map(
    favoriteGames.data?.map((game) => [game.id, game]),
  );
  const games = (favoriteEntries ?? []).flatMap(
    (entry) => gamesById.get(entry.gameId) ?? [],
  );
  const hasOwnCover = !!coverCaptureUrl || !!bannerSrc || !!profile.bannerVideo;
  const picked =
    games.find((game) => game.id === pickedId) ??
    (hasOwnCover ? undefined : games[0]);
  const pickedArt =
    isOverview && picked
      ? getGameArtUrl(picked, ImageSize.SCREENSHOT_HUGE)
      : undefined;
  const visibilities = isOwner
    ? new Map(
        favoriteEntries?.map((entry) => [
          entry.gameId,
          toLibraryVisibilityLevel(entry.visibility),
        ]),
      )
    : undefined;

  return (
    <div
      ref={setRoot}
      className={classes.profileView}
      data-testid={"xbox-profile-gamercard"}
      data-wide={isWide ? "" : undefined}
      data-compact={isOverview ? undefined : ""}
    >
      <aside className={classes.rail}>
        <div className={classes.about}>
          <div className={classes.story}>
            {profile.bio && <Text className={classes.bio}>{profile.bio}</Text>}
          </div>
          <div className={classes.aside}>
            <div className={classes.featured}>
              <ProfileFeaturedAchievements targetUserId={userId} />
            </div>
            <div className={classes.connections}>
              <ProfileUserInfoConnections userId={userId} iconOnly />
            </div>
          </div>
        </div>

        <div className={classes.sections}>{navigation}</div>
      </aside>

      <div className={classes.main}>
        <div className={classes.cover}>
          <div className={classes.art} aria-hidden>
            {pickedArt ? (
              <img
                key={pickedArt}
                data-testid={"profile-stage-art"}
                src={pickedArt}
                alt={""}
                className={classes.gameArt}
              />
            ) : (
              <div
                className={classes.heroArt}
                style={
                  !coverCaptureUrl && !profile.bannerVideo && bannerSrc
                    ? { backgroundImage: `url(${bannerSrc})` }
                    : undefined
                }
              >
                {coverCaptureUrl && coverCapture && (
                  <img
                    data-testid={"profile-cover-capture"}
                    src={coverCaptureUrl}
                    alt={""}
                    style={getCaptureCropStyle(coverCapture.crop)}
                    className={"absolute inset-0 h-full w-full"}
                  />
                )}
                {profile.bannerVideo && (
                  <ProfileVideo
                    video={profile.bannerVideo}
                    poster={bannerSrc}
                    className={classes.heroVideo}
                  />
                )}
              </div>
            )}
          </div>

          <div className={classes.identity}>
            <div className={classes.who}>
              <div className={classes.avatar}>
                {perks?.border ? (
                  <SupporterAvatarFrame accent={perks.accent}>
                    {avatar}
                  </SupporterAvatarFrame>
                ) : (
                  avatar
                )}
              </div>
              <div className={classes.name}>
                <div className={classes.nameRow}>
                  <Title order={1} className={classes.gamertag}>
                    {profile.username}
                  </Title>
                  <UserRoleBadge roles={profile.roles} />
                  {perks?.liveProfile && (
                    <SupporterPresenceChip userId={userId} perks={perks} />
                  )}
                </div>
                <div className={classes.level}>
                  <Text className={classes.levelValue}>
                    {t("user.labels.level", {
                      level: level?.currentLevel ?? 1,
                    })}
                  </Text>
                  <div
                    className={classes.xp}
                    role={"progressbar"}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={xp}
                    aria-label={t("user.labels.xp", {
                      exp: currentLevelExp,
                      cost: levelUpExpCost,
                    })}
                  >
                    <span
                      className={classes.xpFill}
                      style={{ width: `${xp}%` }}
                    />
                  </div>
                  <Text className={classes.xpLabel}>
                    {t("user.labels.xp", {
                      exp: currentLevelExp,
                      cost: levelUpExpCost,
                    })}
                  </Text>
                  {perks?.badge && (
                    <SupporterBadge variant={"text"} perks={perks} />
                  )}
                  {perks?.titleKey && (
                    <SupporterTitle titleKey={perks.titleKey} perks={perks} />
                  )}
                </div>
                <div className={classes.meta}>
                  <ProfileFollowInfo
                    targetUserId={userId}
                    criteria={FollowInfoRequestDto.criteria.FOLLOWERS}
                  />
                  <ProfileFollowInfo
                    targetUserId={userId}
                    criteria={FollowInfoRequestDto.criteria.FOLLOWING}
                  />
                  {memberSince && (
                    <Text className={classes.since}>
                      {t("profile.memberSince", { date: memberSince })}
                    </Text>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={classes.actions}>
            <ProfileAvatarSectionButtons userId={userId} />
            {isOwner &&
              !coverCaptureUrl &&
              !profile.banner &&
              !profile.bannerVideo && (
                <Button
                  variant={"default"}
                  radius={"md"}
                  size={"compact-sm"}
                  leftSection={<IconPhoto size={14} aria-hidden />}
                  onClick={() => settings.open("profile", "images")}
                >
                  {t("profile.overview.addBanner")}
                </Button>
              )}
          </div>
        </div>

        <div className={classes.content}>
          <XboxProfileSideSlot.Provider
            value={isWide && isOverview ? sideSlot : null}
          >
            {children}
          </XboxProfileSideSlot.Provider>
        </div>
      </div>

      {isOverview && (
        <div className={classes.side}>
          {!isHidden && (
            <>
              <XboxProfileStats userId={userId} />
              <XboxProfileFavorites
                games={games}
                isLoading={favorites.isLoading || favoriteGames.isLoading}
                isOwner={isOwner}
                selectedId={picked?.id}
                visibilities={visibilities}
                onSelect={(gameId) =>
                  setPickedId((current) => (current === gameId ? null : gameId))
                }
              />
            </>
          )}
          <div ref={setSideSlot} className={classes.sideSlot} />
        </div>
      )}
    </div>
  );
};

export { XboxProfileView };
