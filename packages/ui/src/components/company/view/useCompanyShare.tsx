import { useTranslation } from "@repo/locales";
import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";
import { useShareText } from "#@/context";

/**
 * Share actions of the company and franchise pages. Uses the app's share hook
 * (Web Share API on web, Capacitor's sheet on mobile) and falls back to
 * copying the canonical link when sharing is unavailable or dismissed.
 */
export function useCompanyShare(name: string, canonicalPath: string) {
  const { t } = useTranslation();
  const shareText = useShareText();

  // The canonical path is enough on the server; the absolute URL is built in
  // the browser so the copied link can be pasted anywhere.
  const canonicalUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${canonicalPath}`
      : canonicalPath;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      notifications.show({
        message: t("company.share.copied"),
        icon: <IconCheck size={18} />,
      });
    } catch {
      notifications.show({ message: canonicalPath });
    }
  };

  const share = async () => {
    try {
      await shareText(`${name} - ${canonicalUrl}`);
    } catch {
      await copyLink();
    }
  };

  return { canonicalUrl, copyLink, share };
}
