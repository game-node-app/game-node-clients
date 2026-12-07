import { AppPage } from "@/components/general/AppPage";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { ProfileCapturesPageView, useUserId } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  userId?: string;
}

/**
 * Standalone captures gallery (`/profile/:userId/captures`). Visitors can open
 * another player's gallery; the owner gets the bulk actions and upload entry.
 */
const UserCapturesPage = ({ userId }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const ownUserId = useUserId();
  const userIdToUse = userId ?? ownUserId;

  return (
    <AppPage
      title={t("captures.common.title")}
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
      {userIdToUse && (
        // The page header already has a back button.
        <ProfileCapturesPageView userId={userIdToUse} withBackLink={false} />
      )}
    </AppPage>
  );
};

export default UserCapturesPage;
