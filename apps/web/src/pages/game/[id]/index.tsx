import { Box, Tabs } from "@mantine/core";
import {
  DEFAULT_GAME_INFO_VIEW_DTO,
  GameInfoAchievementsScreen,
  GameInfoCapturesScreen,
  GameInfoOverviewScreen,
  GameInfoPostsScreen,
  GameInfoReviewScreen,
  GameInfoTabs,
  GameInfoTabValue,
  GameInfoView,
  buildPresenterComponent,
  useAppExperience,
  useGame,
  useGameCapturesSummary,
  useUrlState,
  useUserView,
} from "@repo/ui";
import {
  Game,
  GameRepositoryFindOneDto,
  GameRepositoryService,
  ReviewScoreResponseDto,
  ReviewsService,
  StatisticsSourceRequestDto,
} from "@repo/wrapper/server";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import { useEffect, useRef } from "react";
import { OpenGraph } from "../../../components/general/OpenGraph";
import {
  fetchForSeo,
  gameCoverUrl,
  isNotFoundError,
  SITE_URL,
} from "../../../util/seo";
import sourceType = StatisticsSourceRequestDto.sourceType;

const GameInfoViewPresenter = buildPresenterComponent(
  "GameInfoView",
  GameInfoView,
);

export const getServerSideProps = async (
  context: GetServerSidePropsContext,
) => {
  const queryId = context.query.id;
  const idAsNumber =
    typeof queryId === "string" && /^\d+$/.test(queryId)
      ? Number(queryId)
      : NaN;
  if (!Number.isSafeInteger(idAsNumber) || idAsNumber <= 0) {
    return { notFound: true } as const;
  }
  const dto: GameRepositoryFindOneDto = DEFAULT_GAME_INFO_VIEW_DTO;

  const queryClient = new QueryClient();

  const [game, score] = await Promise.all([
    queryClient
      .fetchQuery({
        queryKey: ["game", idAsNumber, dto],
        queryFn: (): Promise<Game | undefined> =>
          GameRepositoryService.gameRepositoryControllerFindOneByIdV1(
            idAsNumber,
            dto,
          ),
      })
      .catch((error: unknown) => (isNotFoundError(error) ? null : undefined)),
    fetchForSeo(() =>
      ReviewsService.reviewsControllerGetScoreForGameIdV1(idAsNumber),
    ),
  ]);
  if (game === null) {
    return { notFound: true } as const;
  }

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
      reviewScore: score ? toSeoReviewScore(score) : null,
    },
  };
};

type SeoReviewScore = { average: number; count: number };

function toSeoReviewScore(
  score: ReviewScoreResponseDto,
): SeoReviewScore | null {
  const { total, ...counts } = score.distribution;
  if (!total) return null;
  const sum = Object.entries(counts).reduce(
    (acc, [rating, count]) => acc + Number(rating) * count,
    0,
  );
  return { average: Math.round((sum / total) * 10) / 10, count: total };
}

/** schema.org `VideoGame` of a game page. */
function gameJsonLd(
  game: Game,
  url: string,
  image: string | null,
  reviewScore: SeoReviewScore | null,
) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: game.name,
    url,
    ...(game.summary ? { description: game.summary } : {}),
    ...(image ? { image } : {}),
    ...(game.firstReleaseDate
      ? { datePublished: game.firstReleaseDate.slice(0, 10) }
      : {}),
    ...(game.genres?.length
      ? { genre: game.genres.map((genre) => genre.name).filter(Boolean) }
      : {}),
    ...(game.platforms?.length
      ? {
          gamePlatform: game.platforms
            .map((platform) => platform.name)
            .filter(Boolean),
        }
      : {}),
    ...(reviewScore
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewScore.average,
            ratingCount: reviewScore.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

const GameInfoPage = ({
  reviewScore = null,
}: {
  reviewScore?: SeoReviewScore | null;
}) => {
  const router = useRouter();
  const experience = useAppExperience();
  const { id, reviewId } = router.query;
  const [, , incrementView] = useUserView(
    typeof id === "string" ? id : undefined,
    sourceType.GAME,
  );

  const [params, setParams] = useUrlState({
    tab: GameInfoTabValue.overview,
  });
  const currentTab = params.tab;

  const visit = useRef<{ id: number; viewId: string } | undefined>(undefined);
  useEffect(() => {
    const gameId =
      typeof id === "string" && /^\d+$/.test(id) ? Number(id) : NaN;
    if (!router.isReady || !Number.isSafeInteger(gameId) || gameId <= 0) {
      visit.current = undefined;
      return;
    }
    if (visit.current?.id !== gameId)
      visit.current = { id: gameId, viewId: crypto.randomUUID() };
    incrementView(visit.current.viewId);
  }, [id, incrementView, router.isReady]);

  /**
   * Effect to render /404 if necessary
   */
  useEffect(() => {
    if (router.isReady && id == undefined) {
      router.push("/404");
    }
  }, [id, router]);

  const idAsNumber = parseInt(id as string, 10);
  const hasGameId = Number.isSafeInteger(idAsNumber) && idAsNumber > 0;

  const gameQuery = useGame(idAsNumber, DEFAULT_GAME_INFO_VIEW_DTO);
  const capturesSummary = useGameCapturesSummary(
    hasGameId ? idAsNumber : undefined,
  );

  const onChange = (tab: GameInfoTabValue) => {
    setParams({ tab: tab });
  };

  const coverUrl = gameCoverUrl(gameQuery.data?.cover?.url);

  return (
    <Box
      pos={"relative"}
      className="mb-12 mt-4"
      mih={"100vh"}
      data-xbox-focus-scope={experience === "console" ? "true" : undefined}
    >
      {gameQuery.data != undefined && (
        <OpenGraph
          title={`${gameQuery.data.name} - GameNode`}
          description={gameQuery.data.summary}
          imageUrl={coverUrl}
          imageAlt={gameQuery.data.name}
          jsonLd={gameJsonLd(
            gameQuery.data,
            `${SITE_URL}/game/${idAsNumber}`,
            coverUrl,
            reviewScore,
          )}
        />
      )}
      {/* The Figma frame is 1144 px; on wide monitors let the page use more of
          the shell width (the tab layout keeps the 360 px side column, so the
          extra space goes to the main column). */}
      <div className="mx-auto flex w-full max-w-[1144px] flex-col gap-2 lg:gap-4 2xl:max-w-[1280px] 3xl:max-w-[1408px]">
        {hasGameId && <GameInfoViewPresenter id={idAsNumber} />}
        <GameInfoTabs
          currentTab={currentTab}
          onChange={onChange}
          gameId={hasGameId ? idAsNumber : undefined}
          capturesCount={capturesSummary.data?.total}
        >
          <Tabs.Panel
            value={GameInfoTabValue.overview}
            className="w-full pt-4 lg:pt-6"
          >
            {hasGameId && (
              <GameInfoOverviewScreen
                gameId={idAsNumber}
                onNavigate={onChange}
              />
            )}
          </Tabs.Panel>
          <Tabs.Panel
            value={GameInfoTabValue.reviews}
            className="w-full pt-4 lg:pt-6"
          >
            {hasGameId && (
              <GameInfoReviewScreen
                gameId={idAsNumber}
                targetReviewId={reviewId as string | undefined}
              />
            )}
          </Tabs.Panel>
          <Tabs.Panel
            value={GameInfoTabValue.captures}
            className="w-full pt-4 lg:pt-6"
          >
            {hasGameId && <GameInfoCapturesScreen gameId={idAsNumber} />}
          </Tabs.Panel>
          <Tabs.Panel
            value={GameInfoTabValue.discussion}
            className="w-full pt-4 lg:pt-6"
          >
            {hasGameId && <GameInfoPostsScreen gameId={idAsNumber} />}
          </Tabs.Panel>
          <Tabs.Panel
            value={GameInfoTabValue.achievements}
            className="w-full pt-4 lg:pt-6"
          >
            {hasGameId && <GameInfoAchievementsScreen gameId={idAsNumber} />}
          </Tabs.Panel>
        </GameInfoTabs>
      </div>
    </Box>
  );
};

export default GameInfoPage;
