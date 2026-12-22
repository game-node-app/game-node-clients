import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { useShareText } from "#@/context/UIProvider";

/** Shares a link with the native sheet; copies it where there is none. */
export function useShareLink() {
  const { t } = useTranslation();
  const shareText = useShareText();

  return async (url: string) => {
    try {
      await shareText(url);
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        notifications.show({ message: t("captures.common.linkCopied") });
      } catch {
        notifications.show({
          color: "red",
          message: t("profile.overview.copyFailed"),
        });
      }
    }
  };
}
