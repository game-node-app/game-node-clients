import { openMainMenu } from "@/util/closeMainMenu";
import { IonButton } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { UserAvatar, useUserLevel, useUserProfile } from "@repo/ui";

/** The web console header's account block; opens the app's side menu. */
const ConsoleHomeProfile = ({ userId }: { userId: string }) => {
  const { t } = useTranslation();
  const profile = useUserProfile(userId);
  const level = useUserLevel(userId);

  return (
    <IonButton
      className={"normal-case"}
      onClick={() => {
        openMainMenu().catch(console.error);
      }}
    >
      <UserAvatar userId={userId} size={32} radius={"xl"} />
      <span className={"ms-2 flex min-w-0 flex-col items-start text-left"}>
        <span className={"max-w-40 truncate text-sm font-semibold"}>
          {profile.data?.username}
        </span>
        <span className={"text-xs text-muted"}>
          {t("user.labels.level", { level: level.data?.currentLevel ?? 1 })}
        </span>
      </span>
    </IonButton>
  );
};

export { ConsoleHomeProfile };
