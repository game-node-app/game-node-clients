import { useCompanyDetails } from "@repo/ui";
import {
  MobileMediaShareActions,
  MobileMediaShareActionsLoading,
} from "./MobileCompanyHeroActions";

/**
 * Share actions of the company page inside the app's floating media header.
 * The company data comes from the same query the page uses, so the actions
 * appear as soon as the hero does; the loading state keeps the chips (design
 * E-M5) disabled.
 */
export function MobileCompanyHeaderActions({
  companyId,
  canonicalPath,
}: {
  companyId: number;
  canonicalPath: string;
}) {
  const { data } = useCompanyDetails(companyId);
  if (!data) return <MobileMediaShareActionsLoading />;

  return (
    <MobileMediaShareActions name={data.name} canonicalPath={canonicalPath} />
  );
}
