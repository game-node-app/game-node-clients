import { IonPage } from "@ionic/react";
import { OnboardingView } from "@repo/ui";
import { useHideTabBar } from "@/components/general/TabBarVisibilityContext";

/**
 * "Living Shelf" onboarding, full screen at `/wizard/init`. The app tab bar is
 * hidden while it is mounted; the compact layout owns its safe areas and its
 * own sticky action bars.
 */
const OnboardingPage = () => {
  useHideTabBar(true);

  return (
    <IonPage>
      <OnboardingView />
    </IonPage>
  );
};

export default OnboardingPage;
