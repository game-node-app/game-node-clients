import { type CSSProperties, useCallback } from "react";
import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CompanyPageView,
  useCompanyDetails,
  useRouter,
  useUrlState,
  type CompanyGameRole,
} from "@repo/ui";
import { AppPage } from "@/components/general/AppPage";
import { MobileCompanyHeaderActions } from "@/components/company/MobileCompanyHeaderActions";

const ROLES: CompanyGameRole[] = ["any", "developer", "publisher"];

interface Props {
  companyId: number;
}

/**
 * Company page in the mobile app (design E-M1…E-M8), reusing the shared
 * `CompanyPageView`: its own mobile layout is the design's, the floating media
 * header carries the share chips and "Ver todos" opens the games list.
 */
const CompanyPage = ({ companyId }: Props) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data } = useCompanyDetails(companyId);
  const [params, setParams] = useUrlState({ role: "any" as CompanyGameRole });
  const role = ROLES.includes(params.role) ? params.role : "any";

  const canonicalPath = data
    ? `/company/${data.id}/${data.slug}`
    : `/company/${companyId}`;

  const onViewAllGames = useCallback(
    (nextRole: CompanyGameRole) => {
      const suffix = nextRole !== "any" ? `?role=${nextRole}` : "";
      void router.push(`/company/${companyId}/games${suffix}`);
    },
    [companyId, router],
  );

  return (
    <AppPage
      withBackButton
      withSearch={false}
      transparentHeader="media"
      endButtons={
        <MobileCompanyHeaderActions
          companyId={companyId}
          canonicalPath={canonicalPath}
        />
      }
      // Full-bleed hero: the content keeps its horizontal padding but starts at
      // the very top, under the floating media header (design E-M1).
      contentProps={{
        style: { "--padding-top": "0px" } as CSSProperties,
      }}
    >
      <IonRefresher
        slot="fixed"
        onIonRefresh={async (event) => {
          await queryClient.invalidateQueries({ queryKey: ["company"] });
          event.detail.complete();
        }}
      >
        <IonRefresherContent />
      </IonRefresher>
      <CompanyPageView
        companyId={companyId}
        role={role}
        canonicalPath={canonicalPath}
        showMobileActions={false}
        onRoleChange={(nextRole) => setParams({ role: nextRole })}
        onViewAllGames={onViewAllGames}
      />
    </AppPage>
  );
};

export default CompanyPage;
