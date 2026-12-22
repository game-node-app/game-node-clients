import { Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  BackToTopButton,
  FeedPageView,
  feedOptions,
  useMediaQueryValue,
  useUserId,
} from "@repo/ui";
import { dehydrate, QueryClient } from "@tanstack/react-query";
import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { getExploreLegacyRedirectDestination } from "../../components/explore/utils";
import { OpenGraph } from "../../components/general/OpenGraph";
import {
  hasSessionCookie,
  parseFeedPostId,
  FEED_PATH,
} from "../../util/feedRoutes";

export const getServerSideProps: GetServerSideProps = async (context) => {
  const legacyRedirect = getExploreLegacyRedirectDestination(context.query, {
    resolvedUrl: context.resolvedUrl,
    locale: context.locale,
  });
  if (legacyRedirect) {
    return {
      redirect: {
        destination: legacyRedirect,
        permanent: false,
      },
    };
  }

  const postId = parseFeedPostId(context.query.postId);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  // The server has no viewer id: an anonymous response (isLiked false) must
  // never be hydrated as fresh for a signed-in browser, so only prefetch when
  // the request carries no session cookie.
  if (!hasSessionCookie(context.req?.headers?.cookie)) {
    const options = feedOptions({
      criteria: "all",
      userId: null,
      postId: postId ?? null,
    });
    try {
      await queryClient.prefetchInfiniteQuery(options);
      if (queryClient.getQueryState(options.queryKey)?.status === "error") {
        queryClient.removeQueries({ queryKey: options.queryKey });
      }
    } catch {
      queryClient.removeQueries({ queryKey: options.queryKey });
    }
  }

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
    },
  };
};

const ExplorePage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const layout = useMediaQueryValue("(max-width: 47.99em)", false)
    ? "mobile"
    : "web";
  const postId = parseFeedPostId(router.query.postId);

  return (
    <Stack className={"mx-auto w-full max-w-[1400px] gap-0 pb-10 xl:pt-6"}>
      <OpenGraph
        title={t("feed.title")}
        description={t("feed.description")}
        canonicalPath={FEED_PATH}
      />
      {!(layout === "mobile" && userId) && <BackToTopButton />}
      <Title order={1} className={"sr-only"}>
        {t("feed.title")}
      </Title>
      <FeedPageView layout={layout} postId={postId} />
    </Stack>
  );
};

export default ExplorePage;
