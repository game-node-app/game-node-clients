import { AppPage } from "@/components/general/AppPage.tsx";
import { useTranslation } from "@repo/locales";
import { LibraryViewRefresher } from "@/components/library/LibraryViewRefresher.tsx";
import { IonButton } from "@ionic/react";
import { IconDice5 } from "@tabler/icons-react";
import { useState } from "react";
import {
  LibraryScreen,
  SessionAuth,
  useUserId,
  useUserProfile,
  WhatToPlayModal,
  TitleLibraryIcon,
} from "@repo/ui";

interface Props {
  userId?: string;
}

const LibraryPage = (props: Props) => {
  const { t } = useTranslation();
  const ownUserId = useUserId();
  const targetUserId = props.userId ?? ownUserId;
  const [pickerOpen, setPickerOpen] = useState(false);

  const isOwnLibrary =
    ownUserId != null &&
    (props.userId == null ||
      props.userId === "undefined" ||
      props.userId === ownUserId);

  useUserProfile(targetUserId);

  return (
    <AppPage
      titleIcon={TitleLibraryIcon}
      title={t("navigation.library")}
      withMenuButton
      withSearch
      endButtons={
        isOwnLibrary ? (
          <IonButton
            onClick={() => setPickerOpen(true)}
            aria-label={t("whatToPlay.libraryButton")}
          >
            <IconDice5 size={20} aria-hidden />
          </IonButton>
        ) : undefined
      }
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
            <WhatToPlayModal
              opened={pickerOpen}
              onClose={() => setPickerOpen(false)}
              initial={{ step: "filters" }}
            />
          </>
        ) : null}
      </SessionAuth>
    </AppPage>
  );
};

export default LibraryPage;
