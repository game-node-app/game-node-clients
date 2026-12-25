import {
  COMPANY_GAMES_PAGE_SIZE,
  CompanyNotFound,
  CompanyPageView,
  getCompanyDetailsQueryKey,
  getCompanyGamesQueryKey,
  useCompanyDetails,
  type CompanyGameRole,
} from "@repo/ui";
import {
  CatalogPagesService,
  type CompanyDetailsResponseDto,
} from "@repo/wrapper/server";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import type { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { OpenGraph } from "../../../components/general/OpenGraph";

const ROLES: CompanyGameRole[] = ["any", "developer", "publisher"];

function parseRole(value: string | string[] | undefined): CompanyGameRole {
  const role = Array.isArray(value) ? value[0] : value;
  return ROLES.includes(role as CompanyGameRole)
    ? (role as CompanyGameRole)
    : "any";
}

function parseCompanyId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function canonicalPath(company: CompanyDetailsResponseDto) {
  return `/company/${company.id}/${company.slug}`;
}

export const getServerSideProps = async (
  context: GetServerSidePropsContext,
) => {
  const companyId = parseCompanyId(context.query.id);
  if (companyId == null) {
    return { notFound: true } as const;
  }

  const role = parseRole(context.query.role);
  const queryClient = new QueryClient();

  let company: CompanyDetailsResponseDto | undefined;
  try {
    company = await queryClient.fetchQuery({
      queryKey: getCompanyDetailsQueryKey(companyId),
      queryFn: () =>
        CatalogPagesService.gameCatalogPagesControllerGetCompanyDetailsV1(
          companyId,
        ),
    });
  } catch (error) {
    // A missing company still renders the page's own 404 state (design E-D5),
    // so the shell and the copy stay in the app instead of Next's 404 page.
    if ((error as { status?: number }).status === 404) {
      return { props: { companyMissing: true } } as const;
    }
    // Other failures are retried on the client, where the error state lives.
  }

  if (company) {
    const slug = Array.isArray(context.query.slug)
      ? context.query.slug[0]
      : context.query.slug;
    // The ID is the only unique key: a missing or stale slug goes to the
    // canonical ID-plus-slug URL, keeping an active role filter.
    if (slug !== company.slug) {
      const suffix = role !== "any" ? `?role=${role}` : "";
      // The locale of a `redirect` destination is not added by Next, so a
      // prefixed locale is kept explicitly (the default locale has no prefix).
      const prefix = context.locale && context.locale !== "en" ? `/${context.locale}` : "";
      return {
        redirect: {
          destination: `${prefix}${canonicalPath(company)}${suffix}`,
          permanent: true,
        },
      } as const;
    }

    await queryClient.prefetchInfiniteQuery({
      queryKey: getCompanyGamesQueryKey(companyId, role, COMPANY_GAMES_PAGE_SIZE),
      queryFn: ({ pageParam }) =>
        CatalogPagesService.gameCatalogPagesControllerGetCompanyGamesV1(
          companyId,
          role,
          pageParam as number,
          COMPANY_GAMES_PAGE_SIZE,
        ),
      initialPageParam: 0,
    });
  }

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
      companyMissing: false,
    },
  } as const;
};

const CompanyPage = ({ companyMissing = false }: { companyMissing?: boolean }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const companyId = parseCompanyId(router.query.id);
  const role = parseRole(router.query.role);
  const company = useCompanyDetails(companyId).data;
  const path = router.asPath.split(/[?#]/)[0] || "/";

  if (companyMissing || companyId == null) {
    return (
      <>
        <OpenGraph
          title={t("company.notFound.title")}
          description={t("company.notFound.description")}
          noIndex
        />
        <div className="mx-auto w-full max-w-[1144px]">
          <CompanyNotFound
            onBack={() => router.back()}
            onExplore={() => void router.push("/home")}
          />
        </div>
      </>
    );
  }

  // Recommended indexability of the API handoff: companies with fewer than 3
  // eligible games stay `noindex, follow`.
  const indexable =
    company == null || company.developedCount + company.publishedCount >= 3;

  const onRoleChange = (nextRole: CompanyGameRole) => {
    void router.replace(
      {
        pathname: router.pathname,
        query: {
          ...router.query,
          ...(nextRole === "any" ? {} : { role: nextRole }),
          ...(nextRole === "any" ? { role: undefined } : {}),
        },
      },
      undefined,
      { shallow: true, scroll: false },
    );
  };

  return (
    <>
      {company && (
        <OpenGraph
          title={t("company.meta.title", { name: company.name })}
          description={
            company.description ??
            t("company.meta.description", { name: company.name })
          }
          imageUrl={company.logo?.url}
          imageAlt={company.name}
          noIndex={!indexable}
        />
      )}
      {/* The Figma frame is 1144 px wide, like the game page. */}
      <div className="mx-auto w-full max-w-[1144px] py-4 md:max-lg:-mx-4 md:max-lg:w-[calc(100%+2rem)]">
        <CompanyPageView
          companyId={companyId}
          role={role}
          onRoleChange={onRoleChange}
          canonicalPath={company ? `${path}` : undefined}
        />
      </div>
    </>
  );
};

export default CompanyPage;
