import type { GetServerSideProps } from "next";
import { getLegacyFeedRedirectDestination } from "../../util/feedRoutes";

/** `/posts` was merged into `/explore`; post links still land on `/explore?postId=`. */
export const getServerSideProps: GetServerSideProps = async (context) => ({
  redirect: {
    destination: getLegacyFeedRedirectDestination(context.query, {
      locale: context.locale,
    }),
    permanent: false,
  },
});

const PostsRedirectPage = () => null;

export default PostsRedirectPage;
