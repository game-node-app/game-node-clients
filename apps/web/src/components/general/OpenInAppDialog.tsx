import React, { useEffect } from "react";
import useOnMobile from "@/components/general/hooks/useOnMobile";
import { useRouter } from "next/router";
import { Anchor, Button, Divider, Drawer, Image, Stack } from "@mantine/core";
import {
  useDisclosure,
  useIsFirstRender,
  useSessionStorage,
} from "@mantine/hooks";
import { useTranslation } from "@repo/locales";

const EXCLUDED_ROUTES = [
  "/",
  "/about",
  "/premium",
  "/desktop",
  "/downloads",
  "/tos",
  "/privacy",
  "/auth",
  "/oauth/consent",
  "/connections/callback/[type]",
  // Full-screen flow: the drawer would cover its action bar.
  "/wizard/init",
];

/**
 * Component that shows an 'open in app' dialog for mobile users.
 * @constructor
 */
const OpenInAppDialog = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const onMobile = useOnMobile();

  /**
   * Necessary because 'useOnMobile' returns true by default for SSR
   */
  const isFirstRender = useIsFirstRender();

  const [hasBeenClosed, setHasBeenClosed] = useSessionStorage({
    key: "open-in-app-dialog-closed",
    defaultValue: false,
    getInitialValueInEffect: false,
  });

  const [opened, { close, open }] = useDisclosure();
  const isExcludedRoute = EXCLUDED_ROUTES.includes(router.pathname);

  useEffect(() => {
    if (!isFirstRender && onMobile && !isExcludedRoute && !hasBeenClosed) {
      open();
    }
  }, [
    hasBeenClosed,
    isFirstRender,
    onMobile,
    open,
    isExcludedRoute,
    setHasBeenClosed,
  ]);

  return (
    <Drawer
      // An open drawer must not follow the user back to an excluded route.
      opened={opened && !isExcludedRoute}
      onClose={() => {
        close();
        setHasBeenClosed(true);
      }}
      withCloseButton
      size="30vh"
      radius="md"
      position={"bottom"}
      title={t("app.betterInApp")}
    >
      <Stack className={"w-full items-center"}>
        <Anchor
          href={
            typeof window != "undefined"
              ? window.location.href
              : process.env.NEXT_PUBLIC_DOMAIN_WEBSITE
          }
          onClick={() => {
            setHasBeenClosed(true);
          }}
        >
          <Button size={"md"}>{t("app.openInApp")}</Button>
        </Anchor>
        <Divider
          label={t("common.or")}
          orientation={"horizontal"}
          className={"w-full"}
        />
        <Anchor
          className={"w-40"}
          href={
            "https://play.google.com/store/apps/details?id=app.gamenode&pcampaignid=web_share"
          }
        >
          <Image
            src={"/img/google_play_badge_english.png"}
            alt={"Get it on Google Play badge"}
          />
        </Anchor>
      </Stack>
    </Drawer>
  );
};

export default OpenInAppDialog;
