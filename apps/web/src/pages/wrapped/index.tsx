import { useTranslation } from "@repo/locales";
import {
  SessionAuth,
  WrappedRecapScreen,
  type RecapPeriod,
} from "@repo/ui";
import { useRouter } from "next/router";
import { OpenGraph } from "@/components/general/OpenGraph";

const RECAP_PERIODS: RecapPeriod[] = ["week", "month", "year"];

const WrappedPage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const initialPeriod = RECAP_PERIODS.find(
    (period) => period === router.query.period,
  );

  return (
    <>
      <OpenGraph title={`${t("mobile.wrapped.title")} | GameNode`} noIndex />
      <SessionAuth>
        <WrappedRecapScreen
          // The query is only known after hydration on this static page.
          key={initialPeriod}
          initialPeriod={initialPeriod}
          fitViewport
          onShare={async (file, back) => {
            const toShare: ShareData = {
              title: t("game.share.title"),
              text: t("game.share.recentlyPlayed"),
              files: back ? [file, back] : [file],
              url: `https://gamenode.app`,
            };

            await navigator.share(toShare);
          }}
        />
      </SessionAuth>
    </>
  );
};

export default WrappedPage;
