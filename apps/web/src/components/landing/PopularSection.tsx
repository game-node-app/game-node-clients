import { Box, Container, Skeleton, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  DEFAULT_REVIEW_EDITOR_EXTENSIONS,
  GameRating,
  GAME_COVER_PLACEHOLDER,
  ImageSize,
  UserAvatarGroup,
  useGame,
  useGameCoverImage,
  useReview,
  useTrendingGames,
  useTrendingReviews,
} from "@repo/ui";
import { StatisticsRankingsRequestDto } from "@repo/wrapper/server";
import { EditorContent, useEditor } from "@tiptap/react";
import Link from "next/link";
import { ReactNode } from "react";
import styles from "@/components/landing/Landing.module.css";

const REQUEST = {
  period: StatisticsRankingsRequestDto.period.MONTH,
  offset: 0,
  limit: 12,
};

/**
 * Two copies of the items scroll by -50%, so the loop is seamless. Either copy
 * can be the half under the pointer while the track moves, so both stay
 * clickable; the duplicate is hidden from assistive technology and removed
 * from the tab order so keyboard and screen reader users meet every item once.
 */
const Marquee = ({
  children,
  count,
  reverse,
}: {
  children: (duplicate: boolean) => ReactNode;
  count: number;
  reverse?: boolean;
}) => (
  <Box className={styles.marquee}>
    <Box
      className={`${styles.marqueeTrack} ${reverse ? styles.marqueeReverse : ""}`}
      style={{ "--duration": `${count * 6}s` } as React.CSSProperties}
    >
      <Box className={styles.marqueeSet}>{children(false)}</Box>
      <Box className={styles.marqueeSet} aria-hidden>
        {children(true)}
      </Box>
    </Box>
  </Box>
);

const GameCard = ({
  gameId,
  duplicate,
}: {
  gameId: number;
  duplicate?: boolean;
}) => {
  const gameQuery = useGame(gameId, { relations: { cover: true } });
  const game = gameQuery.data;
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);
  if (!game) return <Skeleton className={styles.gameCard} />;

  return (
    <Link
      href={`/game/${game.id}`}
      className={styles.gameCard}
      tabIndex={duplicate ? -1 : undefined}
    >
      <img
        src={src ?? GAME_COVER_PLACEHOLDER}
        alt={game.name}
        loading="lazy"
        onError={onError}
      />
    </Link>
  );
};

const ReviewCard = ({
  reviewId,
  duplicate,
}: {
  reviewId: string;
  duplicate?: boolean;
}) => {
  const reviewQuery = useReview(reviewId);
  const review = reviewQuery.data;
  const gameQuery = useGame(review?.gameId, { relations: { cover: true } });
  const game = gameQuery.data;
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG);
  const editor = useEditor(
    {
      extensions: DEFAULT_REVIEW_EDITOR_EXTENSIONS,
      editable: false,
      content: review?.content,
      immediatelyRender: false,
    },
    [review?.content],
  );

  if (!review || !game) return <Skeleton className={styles.reviewCard} />;

  return (
    <Box className={styles.reviewCard}>
      <Box className={styles.reviewHeader}>
        <img
          src={src ?? GAME_COVER_PLACEHOLDER}
          alt=""
          loading="lazy"
          onError={onError}
        />
        <Stack gap={4}>
          {/* Stretched link: its ::after covers the whole card, so the card stays one anchor. */}
          <Link
            href={`/game/${game.id}?reviewId=${reviewId}`}
            className={styles.reviewLink}
            tabIndex={duplicate ? -1 : undefined}
          >
            {game.name}
          </Link>
          <UserAvatarGroup
            userId={review.profileUserId}
            avatarProps={{ size: "xs" }}
            groupProps={{ gap: "xs" }}
            textProps={{ lineClamp: 1, size: "xs", c: "dimmed" }}
            linkTabIndex={duplicate ? -1 : undefined}
          />
          <GameRating value={review.rating} size="md" />
        </Stack>
      </Box>
      {/* The duplicate stays clickable through the card's stretched link; its
          own links must not join the tab order or repeat in the a11y tree. */}
      <EditorContent
        editor={editor}
        className={`${styles.reviewContent} ${duplicate ? styles.reviewContentDuplicate : ""}`}
        inert={duplicate || undefined}
      />
    </Box>
  );
};

export const PopularSection = () => {
  const { t } = useTranslation();
  const gamesQuery = useTrendingGames(REQUEST);
  const reviewsQuery = useTrendingReviews(REQUEST);

  const gameIds = (gamesQuery.data?.items ?? [])
    .map((item) => item.sourceId)
    .filter((id): id is number => typeof id === "number");
  const reviewIds = (reviewsQuery.data?.items ?? [])
    .map((item) => item.sourceId)
    .filter((id): id is string => typeof id === "string");

  if (gameIds.length === 0 && reviewIds.length === 0) return null;

  return (
    <Container component="section" size={1302} className={styles.section}>
      <Stack gap={56}>
        <Stack align="center" gap={16} maw={880} mx="auto" ta="center">
          <Text className={styles.eyebrow}>
            {t("landing.presentation.communityLabel")}
          </Text>
          <Title order={2}>
            {t("landing.presentation.communitySectionTitle")}
          </Title>
          <Text c="dimmed" size="lg">
            {t("landing.presentation.communitySectionDescription")}
          </Text>
        </Stack>
        {gameIds.length > 0 && (
          <Stack gap={24}>
            <Title order={3} fz={20} fw={600} c="dimmed" ta="center">
              {t("landing.presentation.popularGames")}
            </Title>
            <Marquee count={gameIds.length}>
              {(duplicate) =>
                gameIds.map((id) => (
                  <GameCard key={id} gameId={id} duplicate={duplicate} />
                ))
              }
            </Marquee>
          </Stack>
        )}
        {reviewIds.length > 0 && (
          <Stack gap={24}>
            <Title order={3} fz={20} fw={600} c="dimmed" ta="center">
              {t("landing.presentation.popularReviews")}
            </Title>
            <Marquee count={reviewIds.length} reverse>
              {(duplicate) =>
                reviewIds.map((id) => (
                  <ReviewCard key={id} reviewId={id} duplicate={duplicate} />
                ))
              }
            </Marquee>
          </Stack>
        )}
      </Stack>
    </Container>
  );
};
