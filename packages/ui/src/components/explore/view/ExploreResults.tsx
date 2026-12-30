import { Stack } from "@mantine/core";
import {
  ExploreViewValue,
  selectExploreGenre,
} from "#@/components/explore/util/exploreValue";
import { ExploreCommunity } from "#@/components/explore/view/ExploreCommunity";
import { ExploreGenreCharts } from "#@/components/explore/view/ExploreGenreCharts";
import { ExploreRanking } from "#@/components/explore/view/ExploreRanking";

export interface ExploreResultsProps {
  value: ExploreViewValue;
  onChange: (value: ExploreViewValue) => void;
}

/** The community and genre lists, or the ranking once something is selected. */
const ExploreResults = ({ value, onChange }: ExploreResultsProps) => {
  if (value.criteria) {
    return <ExploreRanking value={value} />;
  }

  return (
    <Stack gap={"xl"} className={"w-full"}>
      <ExploreCommunity />
      <ExploreGenreCharts
        period={value.period}
        onSelectGenre={(genreId) =>
          onChange(selectExploreGenre(value, genreId))
        }
      />
    </Stack>
  );
};

export { ExploreResults };
