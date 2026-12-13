import { getUserProfileQueryKey } from "@repo/ui";
import { ProfileResponseDto, ProfileService } from "@repo/wrapper/server";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import type { DehydratedState } from "@tanstack/react-query";
import type { GetServerSidePropsContext, GetServerSidePropsResult } from "next";
import {
  DEFAULT_SITE_LOCALE,
  isNotFoundError,
  localizedPath,
  toSeoProfile,
  type SeoProfile,
} from "@/util/seo";

export interface ProfilePageProps {
  /** Owner of the profile the page renders. */
  userId: string;
  dehydratedState: DehydratedState;
  seoProfile: SeoProfile | null;
}

type ProfilePageResult = GetServerSidePropsResult<ProfilePageProps>;

/**
 * `getServerSideProps` of `/profile/:userId`: loads the profile for the page's
 * metadata and hydrates the anonymous viewer cache key the client computes
 * while the session is still loading.
 */
export async function getProfilePropsByUserId(
  userId: string,
): Promise<ProfilePageResult> {
  const queryClient = new QueryClient();
  let profile: ProfileResponseDto | null = null;
  try {
    profile = await queryClient.fetchQuery({
      queryKey: getUserProfileQueryKey(userId, null),
      queryFn: () => ProfileService.profileControllerFindOneByIdV1(userId),
    });
  } catch (error) {
    if (isNotFoundError(error)) return { notFound: true };
  }

  return {
    props: {
      userId,
      seoProfile: profile ? toSeoProfile(profile) : null,
      dehydratedState: dehydrate(queryClient),
    },
  };
}

/**
 * `getServerSideProps` of a public profile address (`/:slug`). The address is
 * case-insensitive, so a variant spelling of a stored address redirects
 * permanently to it; an unknown one is a real 404.
 *
 * The profile is fetched by slug, then hydrated under the viewer-aware key
 * `ProfileViewContent` reads, so the client does not request it again.
 */
export async function getProfilePropsBySlug(
  ctx: GetServerSidePropsContext,
  slug: string | undefined,
): Promise<ProfilePageResult> {
  // Public files (`/robots.txt`) and every locale-prefixed page keep their own
  // route; a request reaching here for them is not a profile address.
  if (!slug || slug.includes(".")) return { notFound: true };

  const locale = ctx.locale ?? DEFAULT_SITE_LOCALE;
  // Redirects keep the query, so a shared `?tab=` still opens that tab.
  const queryStart = ctx.resolvedUrl.indexOf("?");
  const search = queryStart === -1 ? "" : ctx.resolvedUrl.slice(queryStart);
  let profile: ProfileResponseDto;
  try {
    profile = await ProfileService.profileControllerFindOneBySlugV1(slug);
  } catch (error) {
    if (isNotFoundError(error)) return { notFound: true };
    throw error;
  }

  // Any spelling other than the stored one (letter case included) goes to the
  // single canonical address.
  if (profile.slug && profile.slug !== slug) {
    return {
      redirect: {
        destination: `${localizedPath(locale, `/${profile.slug}`)}${search}`,
        permanent: true,
      },
    };
  }
  if (!profile.slug) {
    // The username changed between the lookup and this response: the profile
    // has no address anymore, so the reader goes to its id page.
    return {
      redirect: {
        destination: `${localizedPath(locale, `/profile/${profile.userId}`)}${search}`,
        permanent: false,
      },
    };
  }

  const queryClient = new QueryClient();
  queryClient.setQueryData(
    getUserProfileQueryKey(profile.userId, null),
    profile,
  );

  return {
    props: {
      userId: profile.userId,
      seoProfile: toSeoProfile(profile),
      dehydratedState: dehydrate(queryClient),
    },
  };
}
