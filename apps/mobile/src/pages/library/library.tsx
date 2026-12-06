import { AppPage } from "@/components/general/AppPage.tsx";
import { useTranslation } from "@repo/locales";
import { LibraryViewRefresher } from "@/components/library/LibraryViewRefresher.tsx";
import {
  LibraryScreen,
  SessionAuth,
  useUserId,
  useUserProfile,
} from "@repo/ui";

interface Props {
  userId?: string;
}

const LibraryPage = (props: Props) => {
  const { t } = useTranslation();
  const ownUserId = useUserId();
  const targetUserId = props.userId ?? ownUserId;

  useUserProfile(targetUserId);

  return (
    <AppPage
      title={t("navigation.library")}
      withMenuButton
      withSearch
      contentProps={{
        fixedSlotPlacement: "before",
      }}
    >
      <SessionAuth
        requireAuth={props.userId == undefined || props.userId === "undefined"}
      >
        {targetUserId ? (
          <>
            <LibraryViewRefresher userId={targetUserId} />
            <LibraryScreen ownerId={targetUserId} />
          </>
        ) : null}
      </SessionAuth>
    </AppPage>
  );
};

export default LibraryPage;
