import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { MobileJournalAchievements } from "@/components/journal/MobileJournalAchievements";
import { useUserId, TitleAchievementsIcon } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";
import { SessionAuth } from "@repo/ui";

interface Props {
  userId: string | undefined;
}

const JournalAchievementsPage = ({ userId }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const ownUserId = useUserId();
  const userIdToUse = userId || ownUserId;

  return (
    <AppPage titleIcon={TitleAchievementsIcon} title={t("navigation.achievements")} withSearch>
      <IonRefresher
        slot={"fixed"}
        onIonRefresh={async (evt) => {
          const promises: Promise<unknown>[] = [
            queryClient.invalidateQueries({
              queryKey: ["journal", "achievements", "obtained"],
            }),
          ];

          await Promise.all(promises);

          evt.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <SessionAuth requireAuth={userId == undefined || userId === "undefined"}>
        {userIdToUse && (
          <MobileJournalAchievements userId={userIdToUse} withUserInfo />
        )}
      </SessionAuth>
    </AppPage>
  );
};

export default JournalAchievementsPage;
