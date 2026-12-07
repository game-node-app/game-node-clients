import { AppPage } from "@/components/general/AppPage";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { CapturesSavedPageView, SessionAuth } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";

/**
 * Private saved list (`/captures/saved`). The header already shows the title
 * and the back button, so the shared view hides both of its own.
 */
const CapturesSavedPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return (
    <AppPage
      title={t("captures.saved.title")}
      withBackButton
      withSearch={false}
    >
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
      <SessionAuth>
        <CapturesSavedPageView showTitle={false} showBackLink={false} />
      </SessionAuth>
    </AppPage>
  );
};

export default CapturesSavedPage;
