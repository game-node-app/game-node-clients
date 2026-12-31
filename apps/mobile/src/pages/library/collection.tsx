import { AppPage } from "@/components/general/AppPage.tsx";
import { useTranslation } from "@repo/locales";
import { LibraryViewRefresher } from "@/components/library/LibraryViewRefresher.tsx";
import { LibraryScreen, SessionAuth, useUserProfile, TitleCollectionsIcon } from "@repo/ui";

interface Props {
  userId: string;
  collectionId: string;
}

const CollectionPage = ({ userId, collectionId }: Props) => {
  const { t } = useTranslation();

  useUserProfile(userId);

  return (
    <AppPage
      titleIcon={TitleCollectionsIcon}
      title={t("navigation.collections")}
      contentProps={{
        fixedSlotPlacement: "before",
      }}
    >
      <SessionAuth requireAuth={userId == undefined}>
        <LibraryViewRefresher userId={userId} collectionId={collectionId} />
        <LibraryScreen ownerId={userId} collectionId={collectionId} />
      </SessionAuth>
    </AppPage>
  );
};

export default CollectionPage;
