import { Button } from "@mantine/core";
import { IconMessages } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { FeedComposerProvider } from "#@/components/feed/composer/FeedComposerProvider";
import { useFeedComposer } from "#@/components/feed/composer/FeedComposerContext";
import { FeedQuickBar } from "#@/components/feed/composer/FeedQuickBar";
import { PostListView } from "#@/components/feed/view/PostListView";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GameInfoTabLayout } from "#@/components/game/info/layout/GameInfoTabLayout";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { ListEmptyState } from "#@/components/general/ListEmptyState";

interface Props {
  gameId: number;
}

function EmptyDiscussion() {
  const { t } = useTranslation();
  const { mode, openPost } = useFeedComposer();
  return (
    <ListEmptyState
      icon={<IconMessages size={28} stroke={1.5} aria-hidden />}
      title={t("feed.states.emptyTitle")}
      action={
        mode === "closed" && (
          <Button color={"brand"} size={"sm"} onClick={() => openPost()}>
            {t("feed.states.create")}
          </Button>
        )
      }
    />
  );
}

/** Discussion tab: the feed's composer and post cards, for one game. */
export function GameInfoPostsScreen({ gameId }: Props) {
  const layout = useOnMobile() ? "mobile" : "web";
  const game = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO).data;

  return (
    <GameInfoTabLayout
      main={
        <FeedComposerProvider
          layout={layout}
          fixedGame={{ id: gameId, name: game?.name ?? "" }}
        >
          <div className={"mx-auto flex w-full max-w-[630px] flex-col gap-4"}>
            <FeedQuickBar layout={layout} />
            <PostListView
              gameId={gameId}
              layout={layout}
              empty={<EmptyDiscussion />}
            />
          </div>
        </FeedComposerProvider>
      }
    />
  );
}
