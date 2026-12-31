import React, { useEffect } from "react";
import useOnMobile from "@/components/general/hooks/useOnMobile";
import { useRouter } from "next/router";
import {
  Anchor,
  Button,
  Drawer,
  Group,
  Image,
  SimpleGrid,
  Text,
} from "@mantine/core";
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
  // A running duel: the drawer would cover the board and the hand.
  "/daily/duel/[id]",
  "/daily/duel/games/[id]",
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
      // Height follows the content instead of a fixed share of the screen.
      styles={{ content: { height: "auto" } }}
      radius="md"
      position={"bottom"}
      title={
        <Group wrap="nowrap" gap="sm">
          <Image
            src={"/img/main-logo.svg"}
            alt={""}
            w={76}
            h={40}
            p={6}
            fit={"contain"}
            // The logo has white lettering: keep a dark tile on light themes.
            bg={"var(--gn-media-scrim)"}
            className={"shrink-0 rounded-md"}
          />
          <Text fw={500}>{t("app.betterInApp")}</Text>
        </Group>
      }
    >
      <SimpleGrid cols={2} spacing="sm" className={"items-center"}>
        <Anchor
          className={"w-36 justify-self-center"}
          href={
            "https://play.google.com/store/apps/details?id=app.gamenode&pcampaignid=web_share"
          }
        >
          <Image
            src={"/img/google_play_badge_english.png"}
            alt={"Get it on Google Play badge"}
          />
        </Anchor>
        <Button
          component="a"
          size={"md"}
          fullWidth
          href={
            typeof window != "undefined"
              ? window.location.href
              : process.env.NEXT_PUBLIC_DOMAIN_WEBSITE
          }
          onClick={() => {
            setHasBeenClosed(true);
          }}
        >
          {t("app.openInApp")}
        </Button>
      </SimpleGrid>
    </Drawer>
  );
};

export default OpenInAppDialog;
