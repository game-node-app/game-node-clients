/**
 * Default `staleTime` of the web and mobile QueryClients: how long cached data
 * counts as fresh. Mount, focus (app resume on mobile) and reconnect only
 * refetch queries older than this, or ones explicitly invalidated, so moving
 * around within a minute costs no requests while nothing on screen is more than
 * about a minute old, including data the server changes on its own (Steam
 * sync, auto-import). Queries that must never refetch set `staleTime: Infinity`.
 */
export const QUERY_STALE_TIME = 60_000;
