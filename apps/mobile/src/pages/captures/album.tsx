import { AppPage } from "@/components/general/AppPage";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { ProfileCaptureAlbumPageView } from "@repo/ui";
import { useQueryClient } from "@tanstack/react-query";

interface Props {
  userId: string;
  albumId: string;
}

/** Narrated capture album (`/profile/:userId/captures/albums/:albumId`). */
const CaptureAlbumPage = ({ userId, albumId }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return (
    <AppPage
      title={t("captures.gallery.albumsTitle")}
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
      <ProfileCaptureAlbumPageView userId={userId} albumId={albumId} />
    </AppPage>
  );
};

export default CaptureAlbumPage;
