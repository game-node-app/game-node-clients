import { PreferencesSupporterItems as SharedItems } from "@repo/ui";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesSupporterItems = () => (
  <PreferencesListProvider>
    <SharedItems href="/preferences/supporter" />
  </PreferencesListProvider>
);

export default PreferencesSupporterItems;
