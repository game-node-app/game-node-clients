import { useFranchiseDetails } from "@repo/ui";
import {
  MobileMediaShareActions,
  MobileMediaShareActionsLoading,
} from "./MobileCompanyHeroActions";

/**
 * Share actions of a franchise inside the app's floating media header, so the
 * back button and the right-hand chips share the toolbar's alignment.
 */
export function MobileFranchiseHeaderActions({
  franchiseId,
  canonicalPath,
}: {
  franchiseId: number;
  canonicalPath: string;
}) {
  const { data } = useFranchiseDetails(franchiseId);
  if (!data) return <MobileMediaShareActionsLoading />;

  return (
    <MobileMediaShareActions name={data.name} canonicalPath={canonicalPath} />
  );
}
