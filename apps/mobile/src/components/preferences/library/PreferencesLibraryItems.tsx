import { PreferencesLibraryItems as Shared } from "@repo/ui";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesLibraryItems = () => (
  <PreferencesListProvider>
    <Shared />
  </PreferencesListProvider>
);

export default PreferencesLibraryItems;
