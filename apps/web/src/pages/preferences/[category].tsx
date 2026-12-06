import React, { useEffect } from "react";
import { useRouter } from "next/router";
import CenteredLoading from "@/components/general/CenteredLoading";
import MobilePreferencesList from "@/components/preferences/MobilePreferencesList";
import { useIsMobileViewport } from "@/components/preferences/useIsMobileViewport";
import { SettingsTab } from "@repo/ui";

/** Old preferences categories, mapped to tabs of the settings modal. */
const CATEGORY_TO_SETTINGS_TAB: Record<string, SettingsTab> = {
  connections: "connections",
  account: "privacy",
  library: "library",
};

/**
 * Below `md` every category shows the mobile app's Preferences list. On desktop preferences moved
 * to the settings modal; shared code (connection callbacks, importer, notifications) still links
 * here, so keep redirecting.
 */
const Category = () => {
  const router = useRouter();
  const { category } = router.query;
  const isMobile = useIsMobileViewport();

  useEffect(() => {
    if (!router.isReady || isMobile !== false) return;
    const tab =
      (typeof category === "string" && CATEGORY_TO_SETTINGS_TAB[category]) ||
      "connections";
    void router.replace(`/home?settings=${tab}`);
  }, [category, router, isMobile]);

  if (isMobile) return <MobilePreferencesList />;

  return <CenteredLoading />;
};

export default Category;
