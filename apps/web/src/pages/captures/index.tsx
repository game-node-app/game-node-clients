import type { GetServerSideProps } from "next";
import { getLegacyFeedRedirectDestination } from "../../util/feedRoutes";

/** `/captures` was merged into `/explore`; `/captures/:id` and `/captures/saved` stay. */
export const getServerSideProps: GetServerSideProps = async (context) => ({
  redirect: {
    destination: getLegacyFeedRedirectDestination(context.query, {
      locale: context.locale,
    }),
    permanent: false,
  },
});

const CapturesRedirectPage = () => null;

export default CapturesRedirectPage;
