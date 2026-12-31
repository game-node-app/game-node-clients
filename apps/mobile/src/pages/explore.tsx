import { useTranslation } from "@repo/locales";
import { AppPage } from "@/components/general/AppPage.tsx";
import { useSearchParameters } from "@/components/general/hooks/useSearchParameters.ts";
import { FeedPageView, parseFeedPostId, TitleExploreIcon } from "@repo/ui";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useQueryClient } from "@tanstack/react-query";

const ExplorePage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const params = useSearchParameters();
  const postId = parseFeedPostId(params.get("postId"));

  return (
    // The feed goes edge to edge: media is full-bleed and the rest has its own
    // side padding, so the default content padding is off.
    <AppPage
      titleIcon={TitleExploreIcon}
      title={t("feed.title")}
      withMenuButton
      contentProps={{ className: "ion-no-padding" }}
    >
      <IonRefresher
        slot={"fixed"}
        onIonRefresh={async (evt) => {
          try {
            await queryClient.resetQueries({
              queryKey: ["feed"],
              type: "active",
            });
          } finally {
            evt.detail.complete();
          }
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <FeedPageView layout="mobile" postId={postId} />
    </AppPage>
  );
};

export default ExplorePage;
