import { useEffect, useRef } from "react";
import { Button, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { useRouter } from "#@/util/link";

/**
 * Warns a player who walks out of a running match: the server gives it to the
 * opponent unless they are back in time.
 */
export const useLeaveWarning = (
  /** The match's address; absent outside one. */
  path: string | undefined,
  running: boolean,
  /** False once a cached app screen is left behind without unmounting. */
  onScreen: boolean,
) => {
  const { t } = useTranslation();
  const router = useRouter();
  // Read when the screen closes, which must not be when the match ends.
  const latest = useRef({ running, t, router });
  useEffect(() => {
    latest.current = { running, t, router };
  });

  useEffect(() => {
    if (!path || !onScreen) return;
    const id = `duel-away-${path}`;
    notifications.hide(id);
    return () => {
      const { running, t, router } = latest.current;
      if (!running) return;
      notifications.show({
        id,
        color: "red",
        autoClose: 10_000,
        title: t("daily.duel.leftTitle"),
        message: (
          <Stack className={"items-start gap-2"}>
            <Text fz={13}>{t("daily.duel.leftWarning")}</Text>
            <Button size={"compact-sm"} onClick={() => void router.push(path)}>
              {t("daily.duel.comeBack")}
            </Button>
          </Stack>
        ),
      });
    };
  }, [path, onScreen]);

  // Closing or reloading the tab takes the browser's own prompt.
  useEffect(() => {
    if (!running) return;
    const confirm = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", confirm);
    return () => window.removeEventListener("beforeunload", confirm);
  }, [running]);
};
