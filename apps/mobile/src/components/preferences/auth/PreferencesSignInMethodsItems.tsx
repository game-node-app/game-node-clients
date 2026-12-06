import { PreferencesSignInMethodsItems as Shared } from "@repo/ui";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesSignInMethodsItems = () => (
  <PreferencesListProvider>
    <Shared />
  </PreferencesListProvider>
);

export default PreferencesSignInMethodsItems;
