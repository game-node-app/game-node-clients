import { useTranslation } from "@repo/locales";
import {
  CompanyGamesListView,
  CompanyPageSkeleton,
  useCompanyDetails,
  useUrlState,
  type CompanyGameRole,
} from "@repo/ui";
import { AppPage } from "@/components/general/AppPage";

const ROLES: CompanyGameRole[] = ["any", "developer", "publisher"];

interface Props {
  companyId: number;
}

/**
 * Full games list of a company (design E-M2): the floating header shows the
 * company name under "Jogos", and the shared list view loads twenty games per
 * page as the user scrolls.
 */
const CompanyGamesPage = ({ companyId }: Props) => {
  const { t } = useTranslation();
  const { data } = useCompanyDetails(companyId);
  const [params, setParams] = useUrlState({ role: "any" as CompanyGameRole });
  const role = ROLES.includes(params.role) ? params.role : "any";

  return (
    <AppPage
      withBackButton
      withSearch={false}
      title={t("company.games.title")}
      subtitle={data?.name}
    >
      {data ? (
        <CompanyGamesListView
          company={data}
          role={role}
          onRoleChange={(nextRole) => setParams({ role: nextRole })}
        />
      ) : (
        <CompanyPageSkeleton />
      )}
    </AppPage>
  );
};

export default CompanyGamesPage;
