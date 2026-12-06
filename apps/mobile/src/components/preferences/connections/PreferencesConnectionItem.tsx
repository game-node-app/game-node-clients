import { PreferencesConnectionRow } from "@repo/ui";
import type { UserConnectionDto } from "@repo/wrapper/server";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";

const PreferencesConnectionItem = ({
  type,
}: {
  type: UserConnectionDto.type;
}) => (
  <PreferencesListProvider>
    <PreferencesConnectionRow type={type} />
  </PreferencesListProvider>
);

export default PreferencesConnectionItem;
