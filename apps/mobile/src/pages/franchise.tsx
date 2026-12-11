import { type CSSProperties } from "react";
import { FranchisePageView, useFranchiseDetails } from "@repo/ui";
import { AppPage } from "@/components/general/AppPage";
import { MobileFranchiseHeaderActions } from "@/components/company/MobileFranchiseHeaderActions";

interface Props {
  franchiseId: number;
}

/**
 * Franchise page in the mobile app, reached from the company's franchise
 * chips. Reuses the shared `FranchisePageView`; the share actions live in the
 * floating media header so the back button and the chips share one alignment.
 */
const FranchisePage = ({ franchiseId }: Props) => {
  const { data } = useFranchiseDetails(franchiseId);
  const canonicalPath = data
    ? `/franchise/${data.id}/${data.slug}`
    : `/franchise/${franchiseId}`;

  return (
    <AppPage
      withBackButton
      withSearch={false}
      transparentHeader="media"
      endButtons={
        <MobileFranchiseHeaderActions
          franchiseId={franchiseId}
          canonicalPath={canonicalPath}
        />
      }
      // Full-bleed hero starting at the top, under the floating media header.
      contentProps={{
        style: { "--padding-top": "0px" } as CSSProperties,
      }}
    >
      <FranchisePageView
        franchiseId={franchiseId}
        canonicalPath={canonicalPath}
        showMobileActions={false}
      />
    </AppPage>
  );
};

export default FranchisePage;
