import { useTranslation } from "@repo/locales";
import { CenteredLoading, RecapStoriesScreen } from "@repo/ui";
import { useRouter } from "next/router";
import { OpenGraph } from "@/components/general/OpenGraph";

/**
 * `/recap/[year]/[userId]/stories`: the five Recap stories in the full-screen
 * viewer (design §11). The card is rendered and exported on the client; the
 * page only parses the route and injects the app share sheet.
 *
 * Deliberately has no `getServerSideProps`: on a server-rendered route,
 * `next/link` only fetches the page data when the link is clicked, which kept
 * "Ver em stories" waiting on a server roundtrip before the route changed and
 * made the Recap look frozen. This page reads the Recap already cached by the
 * Recap screen, sets its metadata on the client and is `noIndex`, so it can
 * stay statically optimized. The static shell shows the shared loading state
 * until the router is ready, so a cold link never renders a blank page.
 */
const RecapStoriesPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { year, userId } = router.query;

  const rawYear = Array.isArray(year) ? year[0] : year;
  const targetYear = Number.parseInt(rawYear ?? "", 10);
  const targetUserId = Array.isArray(userId) ? userId[0] : userId;

  return (
    <>
      <OpenGraph
        title={
          Number.isFinite(targetYear)
            ? `${t("recap.stories.opening.eyebrow", {
                year: targetYear,
              })} | GameNode`
            : "GameNode"
        }
        noIndex
      />
      {!router.isReady ? (
        <CenteredLoading />
      ) : targetUserId && Number.isFinite(targetYear) ? (
        <RecapStoriesScreen
          userId={targetUserId}
          year={targetYear}
          onShare={async (file) => {
            const toShare: ShareData = {
              title: t("game.share.title"),
              text: t("game.share.recentlyPlayed"),
              files: [file],
              url: `https://gamenode.app`,
            };

            await navigator.share(toShare);
          }}
        />
      ) : null}
    </>
  );
};

export default RecapStoriesPage;
