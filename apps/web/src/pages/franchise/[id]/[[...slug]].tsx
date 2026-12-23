import {
  FranchisePageView,
  getFranchiseDetailsQueryKey,
  getFranchiseGamesQueryKey,
  useFranchiseDetails,
} from "@repo/ui";
import {
  CatalogPagesService,
  type FranchiseDetailsResponseDto,
} from "@repo/wrapper/server";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import type { GetServerSidePropsContext } from "next";
import { useRouter as useNextRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { OpenGraph } from "../../../components/general/OpenGraph";

const PAGE_SIZE = 10;

function parseFranchiseId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export const getServerSideProps = async (
  context: GetServerSidePropsContext,
) => {
  const franchiseId = parseFranchiseId(context.query.id);
  if (franchiseId == null) return { notFound: true } as const;

  const queryClient = new QueryClient();

  let franchise: FranchiseDetailsResponseDto | undefined;
  try {
    franchise = await queryClient.fetchQuery({
      queryKey: getFranchiseDetailsQueryKey(franchiseId),
      queryFn: () =>
        CatalogPagesService.gameCatalogPagesControllerGetFranchiseDetailsV1(
          franchiseId,
        ),
    });
  } catch (error) {
    if ((error as { status?: number }).status === 404) {
      return { props: { franchiseMissing: true } } as const;
    }
  }

  if (franchise) {
    const slug = Array.isArray(context.query.slug)
      ? context.query.slug[0]
      : context.query.slug;
    if (slug !== franchise.slug) {
      const prefix =
        context.locale && context.locale !== "en" ? `/${context.locale}` : "";
      return {
        redirect: {
          destination: `${prefix}/franchise/${franchise.id}/${franchise.slug}`,
          permanent: true,
        },
      } as const;
    }

    await queryClient.prefetchInfiniteQuery({
      queryKey: getFranchiseGamesQueryKey(franchiseId, PAGE_SIZE),
      queryFn: ({ pageParam }) =>
        CatalogPagesService.gameCatalogPagesControllerGetFranchiseGamesV1(
          franchiseId,
          pageParam as number,
          PAGE_SIZE,
        ),
      initialPageParam: 0,
    });
  }

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
      franchiseMissing: false,
    },
  } as const;
};

const FranchisePage = ({
  franchiseMissing = false,
}: {
  franchiseMissing?: boolean;
}) => {
  const { t } = useTranslation();
  const router = useNextRouter();
  const franchiseId = parseFranchiseId(router.query.id);
  const franchise = useFranchiseDetails(franchiseId).data;

  return (
    <>
      <OpenGraph
        title={t("franchise.meta.title", {
          name: franchise?.name ?? t("franchise.hero.eyebrow"),
        })}
        description={
          franchise
            ? t("franchise.meta.description", { name: franchise.name })
            : undefined
        }
        noIndex={(franchise?.gameCount ?? 0) < 2}
      />
      <div className="mx-auto w-full max-w-[1144px] py-4 md:max-lg:-mx-4 md:max-lg:w-[calc(100%+2rem)]">
        <FranchisePageView
          franchiseId={franchiseId ?? 0}
          missing={franchiseMissing || franchiseId == null}
          canonicalPath={router.asPath.split(/[?#]/)[0]}
        />
      </div>
    </>
  );
};

export default FranchisePage;
