import { AppPage } from "@/components/general/AppPage";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { CapturesFeedPageView } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";

/** M5 standalone feed (`/captures`): Community by default, with a Following tab. */
const CapturesFeedPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return (
    <AppPage title={t("captures.feed.title")} withBackButton withSearch={false}>
      <IonRefresher
        slot="fixed"
        onIonRefresh={async (event) => {
          try {
            await queryClient.invalidateQueries({ queryKey: ["captures"] });
          } finally {
            event.detail.complete();
          }
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <CapturesFeedPageView />
    </AppPage>
  );
};

export default CapturesFeedPage;
