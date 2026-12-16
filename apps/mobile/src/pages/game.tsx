import { useCallback } from "react";
import { AppPage } from "@/components/general/AppPage.tsx";
import {
  IonRefresher,
  IonRefresherContent,
  useIonViewWillEnter,
  useIonViewWillLeave,
} from "@ionic/react";
import { Tabs } from "@mantine/core";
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
  useGame,
  useGameCapturesSummary,
  useUrlState,
  useUserView,
} from "@repo/ui";
import { StatisticsSourceRequestDto } from "@repo/wrapper/server";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

const GameInfoViewPresenter = buildPresenterComponent(
  "GameInfoView",
  GameInfoView,
);

interface Props {
  gameId: number;
}

const GamePage = ({ gameId }: Props) => {
  const queryClient = useQueryClient();

  const { data: game } = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const capturesSummary = useGameCapturesSummary(gameId);

  const [params, setParams] = useUrlState({
    tab: GameInfoTabValue.overview,
    reviewId: undefined as string | undefined,
  });

  const currentTab = params.tab;

  const [, , incrementView] = useUserView(
    gameId,
    StatisticsSourceRequestDto.sourceType.GAME,
  );

  const active = useRef(false);
  const visit = useRef<{ id: number; viewId: string } | undefined>(undefined);
  const recordVisit = useCallback(() => {
    if (!Number.isSafeInteger(gameId) || gameId <= 0) return;
    if (visit.current?.id !== gameId)
      visit.current = { id: gameId, viewId: crypto.randomUUID() };
    incrementView(visit.current.viewId);
  }, [gameId, incrementView]);
  useIonViewWillEnter(() => {
    active.current = true;
    visit.current = undefined;
    recordVisit();
  }, [gameId, incrementView]);
  useIonViewWillLeave(() => {
    active.current = false;
    visit.current = undefined;
  });
  useEffect(() => {
    if (active.current) recordVisit();
  }, [gameId, incrementView, recordVisit]);

  const onChange = (tab: GameInfoTabValue) => {
    setParams({
      tab,
    });
  };

  return (
    <AppPage
      withSearch
      transparentHeader="media"
      title={game?.name}
      // The header floats over the hero (see `transparentHeader="media"`),
      // so the content starts at the top of the page.
      contentProps={{ className: "game-page-content" }}
    >
      <IonRefresher
        slot={"fixed"}
        onIonRefresh={async (evt) => {
          const promises = [
            queryClient.invalidateQueries({
              queryKey: ["game", gameId],
            }),
            queryClient.invalidateQueries({
              queryKey: ["review", gameId],
            }),
            queryClient.invalidateQueries({
              queryKey: ["reviews", "game-feed", gameId],
            }),
            queryClient.invalidateQueries({
              queryKey: ["posts", "infinite"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["game", "achievements", gameId],
            }),
            queryClient.invalidateQueries({
              queryKey: ["game", "external-stores", gameId],
            }),
          ];
          await Promise.all(promises);
          evt.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <GameInfoViewPresenter id={gameId} />
      {/*
        Only the open tab is mounted: reviews, discussion and achievements
        would otherwise render (and fetch) while the game page slides in.
      */}
      <GameInfoTabs
        currentTab={currentTab}
        onChange={onChange}
        gameId={gameId}
        capturesCount={capturesSummary.data?.total}
        keepMounted={false}
      >
        <Tabs.Panel
          value={GameInfoTabValue.overview}
          className="w-full px-4 pt-4 pb-6"
        >
          <GameInfoOverviewScreen gameId={gameId} onNavigate={onChange} />
        </Tabs.Panel>
        <Tabs.Panel
          value={GameInfoTabValue.reviews}
          className="w-full px-4 pt-4 pb-6"
        >
          <GameInfoReviewScreen
            gameId={gameId}
            targetReviewId={params.reviewId}
            layout="mobile"
            gameName={game?.name}
          />
        </Tabs.Panel>
        <Tabs.Panel
          value={GameInfoTabValue.captures}
          className="w-full px-4 pt-4 pb-6"
        >
          <GameInfoCapturesScreen gameId={gameId} />
        </Tabs.Panel>
        <Tabs.Panel
          value={GameInfoTabValue.discussion}
          className="w-full px-4 pt-4 pb-6"
        >
          <GameInfoPostsScreen gameId={gameId} />
        </Tabs.Panel>
        <Tabs.Panel
          value={GameInfoTabValue.achievements}
          className="w-full px-4 pt-4 pb-6"
        >
          <GameInfoAchievementsScreen gameId={gameId} />
        </Tabs.Panel>
      </GameInfoTabs>
    </AppPage>
  );
};

export default GamePage;
