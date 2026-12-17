import type { QueryClient } from "@tanstack/react-query";
import type {
  CaptureFeedCriteria,
  CaptureGameSortValue,
  CaptureMomentFilter,
  CaptureSortValue,
} from "../util/captureConstants";

/** Page size shared by the gallery, albums and showcase picker. */
export const CAPTURE_PAGE_SIZE = 24;
/** Game page gallery: one page is a few masonry rows on desktop. */
export const CAPTURE_GAME_PAGE_SIZE = 24;
export const CAPTURE_COMMENTS_PAGE_SIZE = 24;
export const CAPTURE_FEED_PAGE_SIZE = 10;
/**
 * The profile gallery is a multi-row grid that keeps growing while the viewer
 * scrolls, so its first page fills several screens instead of one. The API
 * caps `limit` at 100.
 */
export const CAPTURE_GALLERY_PAGE_SIZE = 60;

export interface CaptureListKeyParams {
  gameId?: number | null;
  moment?: CaptureMomentFilter | null;
  albumId?: string | null;
  excludeAlbumId?: string | null;
  search?: string | null;
  sort?: CaptureSortValue;
  limit?: number;
}

/**
 * Hierarchical keys of every captures read. The viewer id is always part of
 * the key: `isLikedByViewer`, `isSavedByViewer` and `viewerShouldBlur` change
 * with the signed-in user, so signing in or out must not reuse a cache entry.
 */
export const capturesKeys = {
  all: ["captures"],

  userList: (
    userId: string | null | undefined,
    viewerId: string | null | undefined,
    params: CaptureListKeyParams = {},
  ) => [
    "captures",
    "user",
    userId ?? null,
    viewerId ?? null,
    {
      gameId: params.gameId ?? null,
      moment: params.moment && params.moment !== "all" ? params.moment : null,
      albumId: params.albumId ?? null,
      excludeAlbumId: params.excludeAlbumId ?? null,
      search: params.search?.trim() || null,
      sort: params.sort ?? "newest",
      limit: params.limit ?? CAPTURE_PAGE_SIZE,
    },
  ],

  userSummary: (
    userId: string | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "user", userId ?? null, viewerId ?? null, "summary"],

  /**
   * Community gallery of one game, as shown on the game page. The viewer id
   * stays in the key because likes, saves and spoiler blur are viewer-specific.
   */
  gameList: (
    gameId: number | null | undefined,
    viewerId: string | null | undefined,
    params: {
      moment?: CaptureMomentFilter | null;
      sort?: CaptureGameSortValue;
      limit?: number;
    } = {},
  ) => [
    "captures",
    "game",
    gameId ?? null,
    viewerId ?? null,
    {
      moment: params.moment && params.moment !== "all" ? params.moment : null,
      sort: params.sort ?? "trending",
      limit: params.limit ?? CAPTURE_GAME_PAGE_SIZE,
    },
  ],

  /** Counts, spoiler blur and moment breakdown of a game's gallery. */
  gameSummary: (
    gameId: number | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "game", gameId ?? null, viewerId ?? null, "summary"],

  detail: (
    captureId: string | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "detail", captureId ?? null, viewerId ?? null],

  quota: (userId: string | null | undefined) => [
    "captures",
    "quota",
    userId ?? null,
  ],

  /**
   * Background processing state of the owner's recent uploads. Lives under the
   * `["captures"]` prefix so the content invalidations also refresh it.
   */
  processing: (userId: string | null | undefined) => [
    "captures",
    "processing",
    userId ?? null,
  ],

  showcase: (
    userId: string | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "showcase", userId ?? null, viewerId ?? null],

  albums: (
    userId: string | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "albums", userId ?? null, viewerId ?? null],

  albumDetail: (
    albumId: string | null | undefined,
    viewerId: string | null | undefined,
  ) => ["captures", "albums", "detail", albumId ?? null, viewerId ?? null],

  feed: (
    criteria: CaptureFeedCriteria,
    viewerId: string | null | undefined,
    limit: number = CAPTURE_FEED_PAGE_SIZE,
  ) => ["captures", "feed", criteria, viewerId ?? null, { limit }],

  /** The viewer's private saved list; only the person who saved sees it. */
  saved: (
    viewerId: string | null | undefined,
    limit: number = CAPTURE_PAGE_SIZE,
  ) => ["captures", "saved", viewerId ?? null, { limit }],

  comments: (captureId: string | null | undefined) => [
    "captures",
    "comments",
    captureId ?? null,
  ],

  steamImport: (userId: string | null | undefined) => [
    "captures",
    "steam-import",
    userId ?? null,
  ],
};

/**
 * Drops every captures read. `userId` additionally refreshes the profile when
 * the change can alter the header (cover capture, extracted accent).
 */
export function invalidateAllCaptureQueries(
  queryClient: QueryClient,
  userId?: string | null,
): void {
  void queryClient.invalidateQueries({ queryKey: capturesKeys.all });

  if (userId) {
    void queryClient.invalidateQueries({
      queryKey: ["userProfile", userId],
    });
  }
}

/**
 * Drops every captures read plus the Journal and the profiles. The game
 * Journal playlog lists the user's captures of that game, so writes that
 * create, edit, move, hide or remove a capture must also drop `["journal"]`.
 * Visibility, crop or game changes (and deletions) can alter or clear the
 * profile cover capture, which the profile header, the mobile sidebar and the
 * cards of the viewers read from `["userProfile"]`, so those are dropped too.
 *
 * Showcase-only writes (ordering, cover capture, palette accent) keep
 * `invalidateAllCaptureQueries`: they never change what the Journal shows.
 */
export function invalidateCaptureContentQueries(
  queryClient: QueryClient,
): void {
  invalidateAllCaptureQueries(queryClient);
  void queryClient.invalidateQueries({ queryKey: ["journal"] });
  void queryClient.invalidateQueries({ queryKey: ["userProfile"] });
  // Reviews can reference captures; deleting or restricting a capture must
  // refresh reader cards (omitted/reflowed blocks) and the editor hydration.
  void queryClient.invalidateQueries({ queryKey: ["reviews"] });
  void queryClient.invalidateQueries({ queryKey: ["review"] });
}
