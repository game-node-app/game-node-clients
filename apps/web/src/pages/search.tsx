import CenteredErrorMessage from "@/components/general/CenteredErrorMessage";
import { OpenGraph } from "@/components/general/OpenGraph";
import { getErrorMessage } from "@/util/getErrorMessage";
import { Center, FocusTrap, Stack, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  buildGameCategoryFilters,
  GameSearchBar,
  GameSearchTips,
  GameSearchViewActions,
  GameView,
  GameViewLayoutOption,
  SimpleInfiniteLoader,
  TGameOrSearchGame,
  useInfiniteSearchGames,
  useUrlState,
} from "@repo/ui";
import { useMemo, useState } from "react";

/**
 * Dedicated search page, the web counterpart of the mobile app's search tab. The shell header
 * below `md` links here; desktop keeps the spotlight.
 */
const GameSearchPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useUrlState(
    {
      query: "",
      includeExtraContent: false,
    },
    {
      replace: true,
    },
  );

  const { includeExtraContent, query } = searchParams;

  const [debouncedQuery] = useDebouncedValue(query ?? "", 300);

  const [layout, setLayout] = useState<GameViewLayoutOption>("grid");

  const isQueryEnabled =
    searchParams.query != undefined && searchParams.query.length >= 3;

  const { data, hasNextPage, fetchNextPage, isFetching, isError, error } =
    useInfiniteSearchGames(
      {
        query: debouncedQuery,
        category: buildGameCategoryFilters({
          includeDlcs: includeExtraContent,
          includeExtraContent: includeExtraContent,
        }),
        limit: 24,
      },
      isQueryEnabled,
    );

  const items = useMemo(() => {
    return data?.pages
      ?.flatMap((page) => page.data?.items)
      .filter((item) => item != undefined) as TGameOrSearchGame[] | undefined;
  }, [data]);

  return (
    <>
      <OpenGraph title={`${t("navigation.search")} - GameNode`} noIndex />
      <Stack className={"mb-8 min-h-96 w-full px-4 pt-2 md:px-0"}>
        <GameView layout={layout}>
          <FocusTrap>
            <GameSearchBar
              initialValue={query}
              onChange={(query) => setSearchParams({ query })}
            />
          </FocusTrap>
          {/* View options and the tip only matter once there is a search. */}
          {isQueryEnabled && (
            <>
              <GameSearchViewActions
                includeExtraContent={includeExtraContent}
                onExtraContentChange={(value) =>
                  setSearchParams({ includeExtraContent: value })
                }
                onLayoutChange={setLayout}
                className={"mt-3"}
              />
              <GameSearchTips className={"mt-1 mb-4"} />
            </>
          )}
          {isError && <CenteredErrorMessage message={getErrorMessage(error)} />}
          {!isQueryEnabled ? (
            <Center>
              <Text>{t("mobile.search.startTyping")}</Text>
            </Center>
          ) : (
            <>
              <GameView.Content items={items}>
                <GameView.LoadingSkeletons isVisible={isFetching} />
              </GameView.Content>
              <SimpleInfiniteLoader
                fetchNextPage={async () => {
                  if (isFetching) return;
                  await fetchNextPage();
                }}
                isFetching={isFetching}
                hasNextPage={hasNextPage}
              />
            </>
          )}
        </GameView>
      </Stack>
    </>
  );
};

export default GameSearchPage;
