import { PreferencesAppearanceItems as Shared } from "@repo/ui";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesAppearanceItems = () => (
  <PreferencesListProvider>
    <Shared />
  </PreferencesListProvider>
);

export default PreferencesAppearanceItems;
