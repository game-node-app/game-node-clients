import React, { useEffect } from "react";
import { useRouter } from "next/router";
import CenteredLoading from "@/components/general/CenteredLoading";
import { OpenGraph } from "@/components/general/OpenGraph";
import MobilePreferencesList from "@/components/preferences/MobilePreferencesList";
import { useIsMobileViewport } from "@/components/preferences/useIsMobileViewport";
import { useTranslation } from "@repo/locales";

/**
 * Below `md` this is the mobile app's Preferences list; on desktop preferences live in the
 * settings modal (`?settings=<tab>`).
 */
const Index = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const isMobile = useIsMobileViewport();

  useEffect(() => {
    if (router.isReady && isMobile === false) {
      void router.replace("/home?settings=connections");
    }
  }, [router, isMobile]);

  if (isMobile) {
    return (
      <>
        <OpenGraph title={`${t("navigation.settings")} - GameNode`} noIndex />
        <MobilePreferencesList />
      </>
    );
  }

  return <CenteredLoading />;
};

export default Index;
