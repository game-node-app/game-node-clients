import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { LibraryViewRefresher } from "@/components/library/LibraryViewRefresher";
import { LibraryScreen, SessionAuth, useUserId } from "@repo/ui";

interface Props {
  collectionId: string;
}

const CollectionReorderPage = ({ collectionId }: Props) => {
  const { t } = useTranslation();
  const userId = useUserId();

  return (
    <AppPage
      title={t("library.toolbar.reorder")}
      withSearch={false}
      contentProps={{
        fixedSlotPlacement: "before",
      }}
    >
      <SessionAuth requireAuth>
        {userId ? (
          <>
            <LibraryViewRefresher userId={userId} collectionId={collectionId} />
            <LibraryScreen
              ownerId={userId}
              collectionId={collectionId}
              initialReorderMode
            />
          </>
        ) : null}
      </SessionAuth>
    </AppPage>
  );
};

export default CollectionReorderPage;
