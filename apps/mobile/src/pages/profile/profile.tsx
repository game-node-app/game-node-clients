import { AppPage } from "@/components/general/AppPage";
import { useMobileCaptureUpload } from "@/components/captures/useMobileCaptureUpload";
import { IonFab, IonRefresher, IonRefresherContent } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { ProfileViewContent, SessionAuth, useUserId } from "@repo/ui";
import { IconCamera } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  userId?: string;
}

const ProfilePage = ({ userId }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const ownUserId = useUserId();
  const userIdToUse = userId ?? ownUserId;
  const isOwnProfile = !!ownUserId && userIdToUse === ownUserId;
  const captureUpload = useMobileCaptureUpload({ userId: userIdToUse });

  return (
    <AppPage
      withMenuButton
      title={t("navigation.profile")}
      contentProps={{
        fixedSlotPlacement: "before",
      }}
    >
      <IonRefresher
        slot="fixed"
        onIonRefresh={async (event) => {
          const queryKeys = [
            ["userProfile", userIdToUse],
            ["user-level", userIdToUse],
            ["user", "follow", "info"],
            ["collection-entries", "favorites", userIdToUse],
            ["collection-entries", "all", userIdToUse],
            ["library", userIdToUse],
            ["connections", "user", userIdToUse],
            ["playtime", "user", userIdToUse],
            ["achievement", "obtained", "all", userIdToUse],
            ["achievements", "v2", userIdToUse],
            ["achievements", "progress", userIdToUse],
            ["game", "achievements", "obtained", userIdToUse],
            ["journal", "overview", userIdToUse],
            ["journal", "achievements", "obtained", userIdToUse],
            ["reviews", "all", userIdToUse],
            ["reviews", "profile-feed", userIdToUse],
            ["activities", "latest", userIdToUse],
            ["posts", "infinite", undefined, undefined, userIdToUse],
            ["captures"],
          ];

          try {
            if (userIdToUse) {
              await Promise.all(
                queryKeys.map((queryKey) =>
                  queryClient.invalidateQueries({ queryKey }),
                ),
              );
            }
          } finally {
            event.detail.complete();
          }
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <SessionAuth requireAuth={userId == undefined}>
        {userIdToUse && (
          <ProfileViewContent key={userIdToUse} userId={userIdToUse} />
        )}
      </SessionAuth>
      {isOwnProfile && (
        <IonFab
          slot="fixed"
          vertical="bottom"
          horizontal="end"
          className="ion-margin-end"
          style={{ marginBottom: "calc(88px + env(safe-area-inset-bottom))" }}
        >
          <button
            type="button"
            onClick={captureUpload.openUpload}
            className="bg-brand text-on-brand focus-visible:ring-focus flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg focus-visible:outline-none focus-visible:ring-2"
          >
            <IconCamera size={18} aria-hidden />
            {t("captures.common.uploadShort")}
          </button>
        </IonFab>
      )}
      {isOwnProfile && captureUpload.modals}
    </AppPage>
  );
};

export default ProfilePage;
