import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";

export type ErrorToastKind = "session" | "offline" | "generic";

const TITLE_KEYS = {
  offline: "errors.toast.offlineTitle",
  generic: "errors.toast.title",
} as const;

const ErrorToastTitle = ({ kind }: { kind: Exclude<ErrorToastKind, "session"> }) => {
  const { t } = useTranslation();
  return <>{t(TITLE_KEYS[kind])}</>;
};

/**
 * The body of an error toast. A session or connection problem is explained in the
 * user's language instead of showing the raw "Unauthorized" or "Failed to fetch".
 */
const ErrorToastBody = ({
  kind,
  message,
  toastId,
}: {
  kind: ErrorToastKind;
  message: string;
  toastId: string;
}) => {
  const { t } = useTranslation();
  const redirectToAuth = useRedirectToAuth();

  if (kind === "offline") return <>{t("errors.toast.offlineMessage")}</>;
  if (kind === "generic") return <>{message}</>;

  // The title lives here too, so the button sits beside both lines.
  return (
    <Group component={"span"} justify={"space-between"} wrap={"nowrap"} gap={"sm"}>
      <Stack component={"span"} gap={2}>
        <Text component={"span"} inherit fw={700}>
          {t("errors.toast.sessionTitle")}
        </Text>
        <Text component={"span"} inherit>
          {t("errors.toast.sessionMessage")}
        </Text>
      </Stack>
      <Button
        size={"compact-sm"}
        className={"shrink-0"}
        onClick={() => {
          notifications.hide(toastId);
          void redirectToAuth();
        }}
      >
        {t("errors.toast.signIn")}
      </Button>
    </Group>
  );
};

export { ErrorToastBody, ErrorToastTitle };
