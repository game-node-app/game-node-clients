import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { useOwnUserConnections } from "#@/components/connections/hooks/useOwnUserConnections";
import { useRetryConnectionSync } from "#@/components/connections/hooks/useRetryConnectionSync";
import { getCoverUrl } from "#@/components/game/util/getCoverUrl";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useLibraryEntryActions } from "#@/components/library/actions/useLibraryEntryActions";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { usePlaytimeForGame } from "#@/components/playtime/hooks/usePlaytimeForGame";
import { getGameArtUrl } from "#@/theme/experiences/console/gameArt";
import { cn, Link, useRouter } from "#@/util";
import { HomeV5HeroActions, toHomeV5ActionsEntry } from "./HomeV5HeroActions";
import { HomeV5HeroRow } from "./HomeV5HeroRow";
import { HomeV5SyncStatus } from "./HomeV5SyncStatus";
import { useHomeV5HeroFocus } from "./useHomeV5HeroFocus";
import { useHomeV5SuggestionDismissal } from "./useHomeV5SuggestionDismissal";
import {
  formatHomeV5Month,
  getHomeV5LastPlayed,
  getHomeV5SourceStore,
} from "./heroFormat";
import {
  getHomeV5HeroPlaytimeHours,
  getLatestLastPlayedDate,
  pickPrimaryPlaytime,
} from "./heroFocus";
import { resolveHomeV5SyncState } from "./heroSync";
import classes from "./HomeV5Hero.module.css";

/**
 * Tallest height the hero content has had at its current width. Switching the
 * focused game changes the title wrap, the meta and the sync card; the hero
 * keeps this height (content anchored to the bottom) so the cover row and the
 * page below stay put. A width change (resize, rotation) starts over.
 */
function useTallestContentHeight() {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!node) return;
    let width = -1;
    let tallest = 0;
    const observer = new ResizeObserver(() => {
      const nextWidth = node.offsetWidth;
      const nextHeight = node.offsetHeight;
      if (nextWidth !== width || nextHeight > tallest) {
        width = nextWidth;
        tallest = nextHeight;
        setHeight(nextHeight);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, height] as const;
}

export interface HomeV5HeroProps {
  /** Which app renders the hero (their shells differ in geometry). */
  layout: "web" | "mobile";
  /** Inline search UI (web); the app opens its dedicated search screen. */
  search?: ReactNode;
  /**
   * Collapse the hero to only the search slot while searching. The slot keeps
   * its place in the tree, so the field is not remounted while typing.
   */
  searchActive?: boolean;
}

/**
 * Signed-in Home V5 hero: artwork of the focused game behind its eyebrow,
 * title, meta line, sync state, action buttons and cover row, followed by the
 * home search block on web.
 *
 * The focus follows `useHomeV5HeroFocus` (latest played → library playing →
 * trending); selecting a cover (or focusing/hovering it) switches the art,
 * title, meta, sync state and action target.
 */
export function HomeV5Hero({
  layout,
  search,
  searchActive = false,
}: HomeV5HeroProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const focus = useHomeV5HeroFocus();
  const [contentRef, contentHeight] = useTallestContentHeight();
  const focused = focus.focused;
  const { onFocusGame } = focus;

  // A menu or dialog opened from the actions belongs to the game it was opened
  // on: pin that game (a refetch could pick another one) and stop the autoplay
  // until everything is closed.
  const [holds, setHolds] = useState(0);
  const held = holds > 0;
  const handleHoldChange = useCallback(
    (delta: 1 | -1) => setHolds((count) => count + delta),
    [],
  );
  useEffect(() => {
    if (held && focused) onFocusGame(focused);
  }, [held, focused, onFocusGame]);

  const focusedId = focused?.id ?? focus.focusedId;

  const playtimeQuery = usePlaytimeForGame(userId, focusedId);
  const playtimes = playtimeQuery.data ?? [];
  const entryQuery = useOwnCollectionEntryForGameId(focusedId);
  const entry = entryQuery.data ?? null;
  const summaryQuery = useLibrarySummary({ ownerId: userId });
  const libraryCount = summaryQuery.data?.total;

  const connectionsQuery = useOwnUserConnections({ enabled: !!userId });
  const [suggestionDismissed, dismissSuggestion] = useHomeV5SuggestionDismissal(
    userId,
    focusedId,
  );

  const primaryPlaytime = pickPrimaryPlaytime(playtimes);
  const hours = getHomeV5HeroPlaytimeHours(playtimes);
  const lastPlayedDate = getLatestLastPlayedDate(playtimes);

  const resolvedSyncState = resolveHomeV5SyncState({
    connections: connectionsQuery.data,
    connectionsLoading: !!userId && connectionsQuery.isPending,
    connectionsError: connectionsQuery.isError,
    playtimeSource: primaryPlaytime?.source,
    libraryStatus: entry?.status ?? null,
    lastPlayedDate,
    hours,
    suggestionDismissed,
  });

  // "Tentar de novo" shows "Sincronizando" right away, like the annotation.
  const retryConnectionSync = useRetryConnectionSync();
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (!retrying) return;
    const timeout = setTimeout(() => setRetrying(false), 5000);
    return () => clearTimeout(timeout);
  }, [retrying]);
  const syncState =
    retrying && resolvedSyncState.kind === "failed"
      ? { kind: "syncing" as const, store: resolvedSyncState.store }
      : resolvedSyncState;

  const actionsEntry = toHomeV5ActionsEntry(entry);
  const actions = useLibraryEntryActions(actionsEntry);

  const backdrop = focused
    ? (getGameArtUrl(focused, ImageSize.FULL_HD) ??
      getSizedImageUrl(getCoverUrl(focused), ImageSize.FULL_HD))
    : undefined;
  // Only crossfade covers after the first paint (same reasoning as ConsoleHero).
  const [initialBackdrop] = useState<string | undefined>(() => backdrop);
  const shouldAnimateBackdrop =
    initialBackdrop != null && backdrop != null && backdrop !== initialBackdrop;

  const handleRetry = (
    store: Parameters<typeof retryConnectionSync.mutate>[0],
  ) => {
    setRetrying(true);
    retryConnectionSync.mutate(store);
  };

  const sourceStore = getHomeV5SourceStore(primaryPlaytime?.source);
  const hasSourceConnection =
    sourceStore != null &&
    (connectionsQuery.data ?? []).some(
      (connection) => connection.type === sourceStore,
    );
  const showLogPlaytime =
    !primaryPlaytime ||
    !sourceStore ||
    (connectionsQuery.isSuccess && !hasSourceConnection);

  // Without an inline search there is nothing to show while searching.
  if (searchActive && !search) return null;

  // Visitors have their own hero (a different scope); this one is signed-in.
  if (!userId) return null;

  const source = focus.source;
  const count = libraryCount;
  let eyebrowKey:
    | "home.v5.hero.eyebrow.recentlyPlayed"
    | "home.v5.hero.eyebrow.recentlyPlayedNoCount"
    | "home.v5.hero.eyebrow.playingNow"
    | "home.v5.hero.eyebrow.playingNowNoCount"
    | "home.v5.hero.eyebrow.trending"
    | "home.v5.hero.eyebrow.trendingNoCount";
  if (layout === "mobile" || count == null) {
    eyebrowKey =
      source === "library"
        ? "home.v5.hero.eyebrow.playingNowNoCount"
        : source === "trending"
          ? "home.v5.hero.eyebrow.trendingNoCount"
          : "home.v5.hero.eyebrow.recentlyPlayedNoCount";
  } else {
    eyebrowKey =
      source === "library"
        ? "home.v5.hero.eyebrow.playingNow"
        : source === "trending"
          ? "home.v5.hero.eyebrow.trending"
          : "home.v5.hero.eyebrow.recentlyPlayed";
  }
  const eyebrow = t(eyebrowKey, { count: count ?? 0 });

  const metaParts: string[] = [];
  if (hours != null) {
    metaParts.push(t("home.v5.hero.meta.hours", { hours }));
  }
  const lastPlayed = getHomeV5LastPlayed(lastPlayedDate);
  if (lastPlayed?.kind === "today") {
    metaParts.push(t("home.v5.hero.meta.playedToday"));
  } else if (lastPlayed?.kind === "yesterday") {
    metaParts.push(t("home.v5.hero.meta.playedYesterday"));
  } else if (lastPlayed?.kind === "daysAgo") {
    metaParts.push(
      t("home.v5.hero.meta.playedDaysAgo", { count: lastPlayed.count }),
    );
  }
  // Figma mobile meta names the hours and the last session only.
  const platformName =
    layout === "web" ? primaryPlaytime?.platform?.name : undefined;
  if (platformName) metaParts.push(platformName);

  if (metaParts.length === 0 && entry) {
    const month = formatHomeV5Month(
      entry.plannedAt ?? entry.createdAt,
      i18n.language,
    );
    if (month) {
      metaParts.push(t("home.v5.hero.meta.inLibrarySince", { month }));
    }
  }
  const meta = metaParts.join(" · ");

  const libraryHref =
    layout === "mobile" && userId ? `/library/${userId}` : "/library";

  return (
    <section
      className={classes.hero}
      data-home-v5-hero
      data-layout={layout}
      data-search-active={searchActive || undefined}
      data-trending-fallback={focus.isTrendingFallback || undefined}
      style={
        contentHeight > 0
          ? ({ "--hv5-content-min": `${contentHeight}px` } as CSSProperties)
          : undefined
      }
    >
      {!searchActive && (
        <div className={classes.media} aria-hidden>
          {backdrop && (
            <div
              key={backdrop}
              className={classes.backdrop}
              data-animate={shouldAnimateBackdrop || undefined}
            >
              <img
                className={classes.backdropImage}
                src={backdrop}
                alt=""
                fetchPriority="high"
              />
            </div>
          )}
          <div className={classes.verticalScrim} />
          <div className={classes.vignette} />
        </div>
      )}

      <div
        ref={contentRef}
        className={cn(classes.content, !searchActive && "media-ink")}
      >
        {!searchActive && (
          <>
            <div className={classes.titleBlock}>
              <Link href={libraryHref} className={classes.eyebrow}>
                {eyebrow}
              </Link>
              <h1 className={classes.title}>{focused?.name ?? "\u00a0"}</h1>
              {meta && <p className={classes.meta}>{meta}</p>}
              <HomeV5SyncStatus
                state={syncState}
                variant="line"
                layout={layout}
                gameName={focused?.name}
                onOpenConnections={() =>
                  void router.push("/preferences/connections")
                }
                onRetry={handleRetry}
                onMoveToPlaying={() => actions.setStatus("playing")}
                onDismissSuggestion={dismissSuggestion}
              />
            </div>

            {focused && !entryQuery.isLoading ? (
              <HomeV5HeroActions
                layout={layout}
                game={focused}
                entry={entry}
                actions={actions}
                showLogPlaytime={showLogPlaytime}
                onHoldChange={handleHoldChange}
              />
            ) : (
              // Holds the buttons' row while the focused entry loads.
              <div className={classes.actions} aria-hidden />
            )}

            <HomeV5SyncStatus
              state={syncState}
              variant="card"
              layout={layout}
              gameName={focused?.name}
              onOpenConnections={() =>
                void router.push("/preferences/connections")
              }
              onRetry={handleRetry}
              onMoveToPlaying={() => actions.setStatus("playing")}
              onDismissSuggestion={dismissSuggestion}
            />

            <HomeV5HeroRow
              gameIds={focus.rowGameIds}
              focusedId={focusedId}
              onFocusGame={onFocusGame}
              paused={held}
              layout={layout}
              isLoading={focus.isLoading}
            />
          </>
        )}

        {search && (
          <div
            className={searchActive ? classes.searchOnly : classes.searchBlock}
          >
            {search}
          </div>
        )}
      </div>
    </section>
  );
}
