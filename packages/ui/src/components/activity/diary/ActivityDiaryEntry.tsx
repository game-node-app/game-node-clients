import { AchievementBadge } from "#@/components/achievement/AchievementBadge";
import { getAchievementText } from "#@/components/achievement/util/achievementDefinitionText";
import { useActivityItemData } from "#@/components/activity/item/useActivityItemData";
import { PostCaptureMosaic } from "#@/components/feed/cards/PostCaptureMosaic";
import { formatFeedRelativeTime } from "#@/components/feed/cards/formatRelativeTime";
import { GameFigureImage } from "#@/components/game/figure/GameFigureImage";
import { useGame } from "#@/components/game/hooks/useGame";
import { GameRating } from "#@/components/general/input/GameRating";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { Link, useRouter } from "#@/util";
import { Badge } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  type ActivityGroupDto,
  ActivityResponseDto as Activity,
  AchievementIconDto,
  CollectionEntry,
} from "@repo/wrapper/server";
import { IconTrophy } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { ActivityDiaryActions } from "./ActivityDiaryActions";
import { ActivityDiaryCard } from "./ActivityDiaryCard";
import { DiaryAchievements } from "./DiaryAchievements";

const STRIP_COVERS = 5;

/** Feed games may come without their cover relation; read it in that case. */
function useDiaryGame(activity: Activity) {
  const data = useActivityItemData(activity);
  const needsCover = !!data.game && data.game.cover === undefined;
  const coverQuery = useGame(
    data.gameId,
    { relations: { cover: true } },
    "off",
    { enabled: needsCover },
  );
  const game = needsCover ? (coverQuery.data ?? data.game) : data.game;
  return { ...data, game };
}

function StripCover({ activity }: { activity: Activity }) {
  const { game, gameHref } = useDiaryGame(activity);
  if (!game) return null;
  return (
    <div className={"w-16 shrink-0 sm:w-20"}>
      <GameFigureImage game={{ ...game, href: gameHref }} />
    </div>
  );
}

function Header({
  activity,
  action,
}: {
  activity: Activity;
  action: ReactNode;
}) {
  const { language } = useI18nContext();

  return (
    <header className={"flex min-w-0 items-center gap-2"}>
      <UserAvatar
        userId={activity.profileUserId}
        profile={activity.profile}
        size={"sm"}
      />
      <p className={"m-0 min-w-0 flex-1 text-sm text-muted"}>
        <Link
          href={`/profile/${activity.profileUserId}`}
          className={"font-semibold text-foreground"}
        >
          {activity.profile?.username}
        </Link>{" "}
        {action}
      </p>
      <time
        dateTime={activity.createdAt}
        className={"shrink-0 self-start text-xs text-muted"}
      >
        {formatFeedRelativeTime(activity.createdAt, language)}
      </time>
    </header>
  );
}

function Excerpt({ content }: { content: string }) {
  return (
    <div className={"max-h-24 overflow-hidden text-sm [&_p]:m-0 [&_p+p]:mt-1"}>
      <RichTextContent content={content} />
    </div>
  );
}

/** Entry about one game: cover on the side, the story next to it. */
function GameEntry({ group }: { group: ActivityGroupDto }) {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const router = useRouter();
  const { activities } = group;
  const [lead] = activities;
  const { game, gameHref, review } = useDiaryGame(lead);

  const isAchievements = lead.type === Activity.type.OBTAINED_GAME_ACHIEVEMENT;
  const completed = activities.some(
    (a) => a.obtainedGameAchievementActivity?.hasCompletedAllAchievements,
  );
  const platinum = activities.some(
    (a) => a.obtainedGameAchievementActivity?.hasObtainedPlatinumTrophy,
  );
  const post = lead.post;
  const featured =
    lead.type === Activity.type.REVIEW ||
    lead.type === Activity.type.POST ||
    completed ||
    platinum;

  const action = (() => {
    switch (lead.type) {
      case Activity.type.REVIEW:
        return t("activity.diary.reviewed");
      case Activity.type.POST:
        return t("activity.diary.posted");
      case Activity.type.OBTAINED_GAME_ACHIEVEMENT:
        if (platinum) return t("activity.diary.platinum");
        if (completed) return t("activity.diary.completed");
        return t("activity.diary.obtained", {
          count: group.totalCount,
        });
      case Activity.type.COLLECTION_ENTRY:
        switch (lead.collectionEntry?.status) {
          case CollectionEntry.status.PLAYING:
          case CollectionEntry.status.ONGOING:
            return t("activity.diary.started");
          case CollectionEntry.status.FINISHED:
            return t("activity.diary.finished");
          case CollectionEntry.status.DROPPED:
            return t("activity.diary.dropped");
          case CollectionEntry.status.PLANNED:
            return t("activity.diary.planned");
          default:
            return t("activity.diary.added");
        }
      default:
        return t("activity.items.unknown");
    }
  })();

  return (
    <ActivityDiaryCard
      weight={featured ? "featured" : "regular"}
      authorId={lead.profileUserId}
    >
      <Header activity={lead} action={action} />
      <div className={"flex min-w-0 items-start gap-3 sm:gap-4"}>
        {game && (
          <div
            className={
              featured ? "w-24 shrink-0 sm:w-32" : "w-16 shrink-0 sm:w-24"
            }
          >
            <GameFigureImage game={{ ...game, href: gameHref }} />
          </div>
        )}
        <div className={"flex min-w-0 flex-1 flex-col gap-2"}>
          {game && (
            <Link href={gameHref} className={"min-w-0"}>
              <h3
                className={
                  "m-0 text-base font-bold text-foreground line-clamp-2"
                }
              >
                {game.name}
              </h3>
            </Link>
          )}
          {(platinum || completed) && (
            <Badge
              variant={"light"}
              leftSection={<IconTrophy size={14} />}
              className={"self-start"}
            >
              {platinum
                ? t("activity.diary.platinumBadge")
                : t("activity.diary.completedBadge")}
            </Badge>
          )}
          {isAchievements && (
            <DiaryAchievements
              activities={activities}
              totalCount={group.totalCount}
            />
          )}
          {review && <GameRating size={"sm"} value={review.rating} />}
          {review?.content && <Excerpt content={review.content} />}
          {post?.content && <Excerpt content={post.content} />}
        </div>
      </div>
      {post?.captures && post.captures.length > 0 && (
        <PostCaptureMosaic
          captures={post.captures}
          layout={onMobile ? "mobile" : "web"}
          gameName={game?.name}
          onOpen={() => void router.push(`/explore?postId=${post.id}`)}
        />
      )}
      <ActivityDiaryActions activityId={group.id} />
    </ActivityDiaryCard>
  );
}

/** Several games added in a row. */
function LibraryEntry({ group }: { group: ActivityGroupDto }) {
  const { t } = useTranslation();
  if (group.totalCount === 1) return <GameEntry group={group} />;

  const hidden = group.totalCount - STRIP_COVERS;

  return (
    <ActivityDiaryCard
      weight={"regular"}
      authorId={group.activities[0].profileUserId}
    >
      <Header
        activity={group.activities[0]}
        action={t("activity.diary.addedMany", { count: group.totalCount })}
      />
      <div className={"flex items-center gap-2 overflow-x-auto"}>
        {group.activities.slice(0, STRIP_COVERS).map((activity) => (
          <StripCover key={activity.id} activity={activity} />
        ))}
        {hidden > 0 && (
          <span className={"shrink-0 text-sm font-semibold text-muted"}>
            +{hidden}
          </span>
        )}
      </div>
      <ActivityDiaryActions activityId={group.id} />
    </ActivityDiaryCard>
  );
}

/** Feats unlocked by a person: what each one is and what it took. */
function BadgesEntry({ group }: { group: ActivityGroupDto }) {
  const { t } = useTranslation();
  const single = group.activities.length === 1;

  return (
    <ActivityDiaryCard
      weight={"regular"}
      authorId={group.activities[0].profileUserId}
    >
      <Header
        activity={group.activities[0]}
        action={t("activity.diary.badges", { count: group.totalCount })}
      />
      <ul className={"m-0 flex list-none flex-col gap-3 p-0"}>
        {group.activities.map((activity) => {
          const definition = activity.obtainedAchievement?.definition;
          const tier = activity.obtainedAchievement?.tier ?? 0;
          const text = definition
            ? getAchievementText(definition, t)
            : undefined;

          return (
            <li
              key={activity.id}
              className={"flex items-center gap-3 sm:gap-4"}
            >
              <AchievementBadge
                icon={definition?.icon as AchievementIconDto | null | undefined}
                tier={tier}
                size={single ? 80 : 48}
              />
              <div className={"flex min-w-0 flex-1 flex-col gap-1"}>
                <h3
                  className={
                    "m-0 text-base font-bold text-foreground line-clamp-2"
                  }
                >
                  {text?.name ?? t("activity.items.unknown")}
                </h3>
                {text?.description && (
                  <p className={"m-0 text-sm text-muted line-clamp-2"}>
                    {text.description}
                  </p>
                )}
                <Badge variant={"light"} className={"self-start"}>
                  {t("activity.diary.level", { level: tier })}
                </Badge>
              </div>
            </li>
          );
        })}
      </ul>
      <ActivityDiaryActions activityId={group.id} />
    </ActivityDiaryCard>
  );
}

function FollowsEntry({ group }: { group: ActivityGroupDto }) {
  const { t } = useTranslation();
  const followed = group.activities.flatMap((activity) =>
    activity.userFollow?.followed ? [activity.userFollow.followed] : [],
  );

  return (
    <ActivityDiaryCard
      weight={"compact"}
      authorId={group.activities[0].profileUserId}
    >
      <Header
        activity={group.activities[0]}
        action={
          <>
            {t("activity.items.followed")}{" "}
            {followed.map((profile, index) => (
              <span key={profile.userId}>
                {index > 0 && ", "}
                <Link
                  href={`/profile/${profile.userId}`}
                  className={"font-semibold text-foreground"}
                >
                  {profile.username}
                </Link>
              </span>
            ))}
          </>
        }
      />
      <ActivityDiaryActions activityId={group.id} />
    </ActivityDiaryCard>
  );
}

export function ActivityDiaryEntry({ group }: { group: ActivityGroupDto }) {
  switch (group.activities[0].type) {
    case Activity.type.ACHIEVEMENT_UNLOCKED:
      return <BadgesEntry group={group} />;
    case Activity.type.FOLLOW:
      return <FollowsEntry group={group} />;
    case Activity.type.COLLECTION_ENTRY:
      return <LibraryEntry group={group} />;
    default:
      return <GameEntry group={group} />;
  }
}
