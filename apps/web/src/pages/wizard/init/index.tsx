import { useTranslation } from "@repo/locales";
import { OnboardingView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

/**
 * "Living Shelf" onboarding. The app shell is skipped for this path (see
 * `GlobalAppShell`); the flow renders full screen and keeps the current step
 * in `?step=`, so refresh and Back keep their place.
 */
export default function OnboardingPage() {
  const { t } = useTranslation();

  return (
    <>
      <OpenGraph title={`${t("onboarding.common.pageTitle")} - GameNode`} noIndex />
      <OnboardingView />
    </>
  );
}
