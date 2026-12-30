import { ExploreAuthors } from "#@/components/explore/community/ExploreAuthors";
import { ExplorePlayingNow } from "#@/components/explore/community/ExplorePlayingNow";
import { ExploreReviewWall } from "#@/components/explore/community/ExploreReviewWall";

/** What people are doing: recent moves, reviews and who is posting. */
const ExploreCommunity = () => (
  <div className={"flex w-full min-w-0 flex-col gap-8"}>
    <ExplorePlayingNow />
    <ExploreReviewWall />
    <ExploreAuthors />
  </div>
);

export { ExploreCommunity };
