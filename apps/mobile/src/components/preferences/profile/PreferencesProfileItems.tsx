import { PreferencesProfileItems as Shared } from "@repo/ui";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesProfileItems = () => (
  <PreferencesListProvider>
    <Shared />
  </PreferencesListProvider>
);

export default PreferencesProfileItems;
