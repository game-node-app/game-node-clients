# Library redesign server handoff

The server side of the library redesign (Figma "Biblioteca · Web + Mobile 2026") is implemented in
this change. Do the client work in a separate change in `game-node-clients`; regenerate the wrapper
from `server_swagger.json` before starting.

This file is the contract the Figma "API" notes point to. Every route, parameter, limit, status code
and payload below was checked against the controllers, DTOs, Swagger output and the integration
specs in this repository.

## What changed for clients

- Library, favorites and collection listings accept the shared filter/sort set.
- Listed entries now carry `rating` (owner review, `null` when absent) and `playtimeSeconds`
  (synced only, `0` when absent). The embedded `game` no longer carries `summary`, `storyline`,
  `url` or `checksum`.
- `orderBy` accepts exactly one key. Sending two keys returns 400.
- New summary endpoint with live counts and facet values.
- New bulk endpoint, new collection full-reorder endpoint and saved views endpoints.
- `POST /v1/collections-entries` accepts optional `startedAt`.
- `DELETE /v1/collections-entries/{id}` now works for an entry that belongs to no collection.
- Playtime filters, sorts and totals use synced playtime only. The Figma copy "ou o informado por
  você" is wrong and must be updated: manually entered playtime is not counted anywhere.

## Routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/v1/collections-entries/library/{id}` | Library listing (`{id}` is the library owner's user id) |
| GET | `/v1/collections-entries/library/{userId}/favorites` | Favorites listing |
| POST | `/v1/collections-entries/collection/{id}` | One collection's listing; filters go in the JSON body |
| GET | `/v1/collections-entries/library/{userId}/summary` | Totals and facet counts for the same filters |
| POST | `/v1/collections-entries/bulk` | Owner bulk action over ids or a filter selection |
| PUT | `/v1/collections-entries/ordering/{collectionId}` | Save a collection's complete custom order |
| GET | `/v1/libraries/views` | List the caller's saved views |
| POST | `/v1/libraries/views` | Create a saved view |
| PATCH | `/v1/libraries/views/{id}` | Update a saved view |
| DELETE | `/v1/libraries/views/{id}` | Delete a saved view |
| PUT | `/v1/libraries/views/order` | Save the full order of the caller's saved views |

The three listings and the summary are public and accept an optional Better Auth session. Bulk,
ordering and saved views require a session (`401` without one).

## Shared listing contract

### Request

`GET /v1/collections-entries/library/{id}` and `GET /v1/collections-entries/library/{userId}/favorites`
take the parameters below in the query string. `POST /v1/collections-entries/collection/{id}` takes
the same names as top-level properties of its JSON body.

GET keys use the existing bracket/repeated form, for example:

```
?status[]=playing&status[]=finished&platformIds[]=6&orderBy[title]=ASC&limit=20&offset=0
```

`status=playing` is accepted as a one-value list. On the POST body, send the array directly:

```json
{
  "status": ["playing", "finished"],
  "platformIds": [6],
  "orderBy": { "title": "ASC" },
  "offset": 0,
  "limit": 20
}
```

### Parameters

| Parameter | Type | Limit / values | Behaviour |
| --- | --- | --- | --- |
| `search` | string | ≤ 256 characters | Existing search. Blank or whitespace-only means no search. A nonblank value that normalizes to empty (`'`, `%%%`, `_`) returns an empty page. |
| `status` | enum list | ≤ 50 values: `playing`, `finished`, `planned`, `dropped`, `ongoing` | Entries match any listed status. `status=playing` equals `status[]=playing`. |
| `platformIds` | integer list | ≤ 50 values | Platforms the owner marked as owned. Entries match any value, once each. |
| `genreIds` | integer list | ≤ 50 values | Game genre ids. Entries match any value, once each. |
| `collectionIds` | uuid list | ≤ 50 values | Entries in any listed collection. For a visitor, ids of non-public collections match nothing. |
| `notInCollection` | boolean | `true` | Entries outside every collection. Combined with `collectionIds`, the two are OR'd. For a visitor, only public collections are considered membership. |
| `isFavorite` | boolean | | Filter by favorite flag. The favorites route is already scoped to favorites. |
| `hasCustomCover` | boolean | | Entries whose game has the owner's custom cover. |
| `hasReview` | boolean | | `true` entries with a review, `false` entries without one. |
| `minRating` | number | 0 to 5, decimals allowed (for example `4.5`) | Owner review rating ≥ value. |
| `includeUnrated` | boolean | | With `minRating`, also keeps entries without a review. Alone, keeps only entries without a review. |
| `playtimeMinSeconds` | integer | ≥ 0, ≤ `playtimeMaxSeconds` | Synced playtime range. |
| `playtimeMaxSeconds` | integer | ≥ 0, ≥ `playtimeMinSeconds` | Synced playtime range. |
| `releaseYearFrom` | integer | ≥ 0, ≤ `releaseYearTo` | Game first-release year range. |
| `releaseYearTo` | integer | ≥ 0, ≥ `releaseYearFrom` | Game first-release year range. |
| `finishYearFrom` | integer | ≥ 0, ≤ `finishYearTo` | Entry finish-year range. Entries without a finish date never match. |
| `finishYearTo` | integer | ≥ 0, ≥ `finishYearFrom` | Entry finish-year range. Entries without a finish date never match. |
| `addedFrom` | date-time | ISO 8601, ≤ `addedTo` | Entry `createdAt` range. |
| `addedTo` | date-time | ISO 8601, ≥ `addedFrom` | Entry `createdAt` range. |
| `visibility` | enum list | ≤ 50 values: `public`, `followers`, `private` | Entry visibility levels, intersected with the levels the viewer may see. Never widens visibility. |
| `inCommon` | boolean | | Entries whose game is also in the signed-in viewer's own library. An anonymous viewer gets an empty page with `pagination.totalItems: 0`. |
| `match` | enum | `all` (default) or `any` | `all` ANDs the filter groups, `any` ORs them. |
| `gameFilters[category][]` | integer list | `EGameCategory` values | Optional explicit content types, on all three listings. Omitted applies main games, remasters, remakes and expanded games; an explicit list replaces it. |
| `gameFilters[status][]` | integer list | `EGameStatus` values | Optional game statuses, on all three listings. |
| `orderBy[<key>]` | enum | exactly one key, `ASC` or `DESC` | Sort key. Keys: `addedDate`, `lastActivity`, `releaseDate`, `title`, `rating`, `playtime`, `userCustom`. |
| `offset` | integer | 0 to 10,000; default 0 | Page offset. |
| `limit` | integer | default 20 | Library and favorites clamp values above 100 to 100. The collection POST clamps above 1,000 to 1,000. |

Invalid input returns `400` before any entry query runs: more than 50 values in one list, an inverted
range (`from > to`), a rating outside 0–5, an unknown `match`, an unknown `orderBy` key, more than one
`orderBy` key, or `userCustom` outside a collection listing.

Booleans accept `true`/`false`; `1`/`0` also work.

### Match semantics

Always applied, in both modes: library scope (or favorites/collection scope), the viewer's allowed
visibility, `search`, and the default content categories when `gameFilters` is omitted.

Filter groups: statuses, platforms, genres, collections plus outside-any-collection, custom cover,
favorites, review written, rating plus unrated, playtime, release years, finish years, added dates,
visibility, in common, explicit game filters. Values within a group match any value. With
`match=all` the groups are ANDed; with `match=any` the groups are ORed inside one bracket. A group
with a range (`playtimeMinSeconds` and `playtimeMaxSeconds`, `releaseYearFrom`/`releaseYearTo`,
`finishYearFrom`/`finishYearTo`, `addedFrom`/`addedTo`) ANDs its own bounds.

### Sort keys

| `orderBy` key | Sort expression |
| --- | --- |
| `addedDate` | Entry `createdAt`; in a collection listing, the date the entry was added to that collection |
| `lastActivity` | Latest of added, planned, started, finished, dropped and last synced play date |
| `releaseDate` | Game `firstReleaseDate` |
| `title` | Game `name` |
| `rating` | Owner review rating |
| `playtime` | Synced playtime sum (`0` when missing) |
| `userCustom` | Position in the collection; collection listing only |

Missing ratings and release dates sort last in both directions. Ties break on the entry id, so
consecutive pages neither repeat nor skip entries. Without `orderBy` no explicit sort is added, as
before.

### Response

Both GET listings and the collection POST return:

```json
{
  "data": [
    {
      "id": "9f0d2c1e-0000-4000-8000-000000000001",
      "gameId": 1029,
      "game": {
        "id": 1029,
        "name": "Halo Infinite",
        "slug": "halo-infinite",
        "category": 0,
        "status": 0,
        "firstReleaseDate": "2021-12-08T00:00:00.000Z",
        "aggregatedRating": 84.2,
        "aggregatedRatingCount": 120,
        "totalRating": 92.1,
        "totalRatingCount": 5
      },
      "ownedPlatforms": [
        { "id": 6, "name": "PC (Microsoft Windows)", "abbreviation": "PC" }
      ],
      "collections": [
        { "id": "c0000000-0000-4000-8000-000000000001", "name": "Backlog curto" }
      ],
      "collectionsMap": [
        {
          "collectionEntryId": "9f0d2c1e-0000-4000-8000-000000000001",
          "collectionId": "c0000000-0000-4000-8000-000000000001",
          "order": 1000
        }
      ],
      "isFavorite": true,
      "status": "playing",
      "visibility": "public",
      "libraryUserId": "u0000000-0000-4000-8000-000000000001",
      "finishedAt": null,
      "startedAt": "2022-02-02T00:00:00.000Z",
      "droppedAt": null,
      "plannedAt": null,
      "createdAt": "2026-01-05T12:00:00.000Z",
      "updatedAt": "2026-02-01T09:30:00.000Z",
      "rating": 4.5,
      "playtimeSeconds": 25200
    }
  ],
  "pagination": {
    "totalItems": 248,
    "totalPages": 13,
    "hasNextPage": true
  }
}
```

Entry fields are unchanged except `rating` and `playtimeSeconds`. `rating` is `null` when the owner
has no review; `playtimeSeconds` is `0` when there is no synced playtime.

The embedded `game` is limited to these columns: `id`, `name`, `slug`, `aggregatedRating`,
`aggregatedRatingCount`, `totalRating`, `totalRatingCount`, `category`, `status`,
`firstReleaseDate`, `createdAt`, `updatedAt`, `igdbUpdatedAt`, `statisticsTargetId`,
`versionParentId`, `versionTitle`. It no longer returns `summary`, `storyline`, `url` or `checksum`.
Any client that needs those fields must fetch the game separately, as the existing `useGames` path
already does.

`pagination` is built by the existing interceptor. It reads the raw request `limit`; when `limit` is
omitted, it computes page metadata with 10 while the DTO loads 20 items. Always send `limit`
explicitly if page metadata matters.

A hidden library or collection, or a search with zero visible matches, returns `200` with
`data: []` and `pagination.totalItems: 0`.

## Summary

`GET /v1/collections-entries/library/{userId}/summary` accepts every listing filter above except
`orderBy`, `limit` and `offset`, plus `facets`. It is public with an optional session.

`facets` is a comma-separated list or repeated/bracketed keys (`facets=statuses,platforms` or
`facets[]=statuses&facets[]=platforms`). At most 15 values. Omitted means "total only". An unknown
facet returns `400`.

Allowed facets and their response shapes:

| Facet | Shape |
| --- | --- |
| `statuses` | `[{ "value": "playing", "count": 41 }]` |
| `platforms` | `[{ "value": 6, "count": 180 }]` (platform id) |
| `genres` | `[{ "value": 12, "count": 33 }]` (genre id) |
| `categories` | `[{ "value": 0, "count": 240 }]` (numeric `EGameCategory`) |
| `collections` | `[{ "collectionId": "...", "count": 42, "gameIds": [1029, 33, 44, 55] }]` |
| `visibility` | `[{ "value": "public", "count": 200 }]` (owner only) |
| `releaseYears` | `[{ "value": 2021, "count": 9 }]` |
| `finishYears` | `[{ "value": 2025, "count": 30 }]` |
| `favorites` | number |
| `outsideAnyCollection` | number |
| `hasCustomCover` | number |
| `hasReview` | number |
| `unrated` | number |
| `inCommon` | number (0 for anonymous) |
| `totalPlaytime` | number (sum of synced seconds) |

`collections` returns up to four `gameIds` per collection, in the collection's custom order, for
cover mosaics. Visitor counts include only visible entries and public collections; `visibility` is
always `[]` for visitors. A hidden or followers-only library the viewer cannot see returns `total: 0`
and empty/zero facets with `200`, not an error.

Example:

```
GET /v1/collections-entries/library/u0000000-0000-4000-8000-000000000001/summary
    ?facets=statuses,platforms,collections,favorites&status[]=playing
```

```json
{
  "total": 248,
  "statuses": [
    { "value": "playing", "count": 41 },
    { "value": "finished", "count": 120 }
  ],
  "platforms": [
    { "value": 6, "count": 180 },
    { "value": 167, "count": 95 }
  ],
  "collections": [
    {
      "collectionId": "c0000000-0000-4000-8000-000000000001",
      "count": 42,
      "gameIds": [1029, 33, 44, 55]
    }
  ],
  "favorites": 12
}
```

Only the requested facets are present. `total` always equals the library listing's
`pagination.totalItems` for the same filters. Use the summary without filters for library-wide
sidebar counts, and with the current filters for the filter popover's live preview ("41 de 248
jogos correspondem") and for "Selecionar todos os N". Only ask for the facets currently rendered;
each requested grouped facet is a separate server query, so debounce popover requests (~300 ms).

## Building group sections

There is no grouped-listing endpoint. Build each section from the summary counts plus one listing
call per visible group, with the group value as a filter and `limit` around 12:

| Section | Header count | Listing filter |
| --- | --- | --- |
| Status | `statuses` | `status[]=<value>` |
| Platform | `platforms` | `platformIds[]=<value>` |
| Genre | `genres` | `genreIds[]=<value>` |
| Category | `categories` | `gameFilters[category][]=<value>` |
| Collection | `collections` (`count`) | `collectionIds[]=<collectionId>` |
| Visibility | `visibility` (facet owner only) | `visibility[]=<value>` |
| Release year | `releaseYears` | `releaseYearFrom=<year>&releaseYearTo=<year>` |
| Finish year | `finishYears` | `finishYearFrom=<year>&finishYearTo=<year>` |
| Favorites | `favorites` | `isFavorite=true` (or the favorites listing) |
| Outside any collection | `outsideAnyCollection` | `notInCollection=true` |
| Custom cover | `hasCustomCover` | `hasCustomCover=true` |
| Reviewed | `hasReview` | `hasReview=true` |
| Unrated | `unrated` | `includeUnrated=true` |
| In common | `inCommon` | `inCommon=true` |

Build the collection mosaic from the facet's `gameIds` and the header from `count`. Categories are
numeric `EGameCategory` values (`0` main, `1` DLC, `2` expansion, `8` remake, `9` remaster,
`10` expanded game, and so on); send them to `gameFilters[category][]`.

Load long group lists (genres, release years) lazily: fetch a section's first page when it scrolls
into view or is expanded, not all sections on page load. Use the facet count for the header and for
"Mostrar N jogos"; use the bulk endpoint's `filters` form for "Selecionar todos os N" instead of
sending the ids loaded on the page.

Do not filter or count over an already loaded page on the client: every count and every section must
come from these endpoints.

## Bulk actions

`POST /v1/collections-entries/bulk`, session required. One request changes many of the caller's own
entries, atomically.

Select entries in exactly one of two ways:

- `entryIds`: string array, at most 1,000 ids. Ids that are not the caller's are ignored and not
  counted.
- `filters`: an object with the shared listing filters. It selects from the caller's whole library,
  not from the loaded page; `orderBy`, `limit` and `offset` do not affect the selection
  (`userCustom` returns `400`, as on any library listing). A selection resolving to more than 5,000
  entries returns `400` and changes nothing.

Sending both, or neither, returns `400`.

`action` is one of:

| Action | Body |
| --- | --- |
| Status | `{ "type": "status", "status": "finished" }` |
| Collections | `{ "type": "collections", "addCollectionIds": ["..."], "removeCollectionIds": ["..."] }` |
| Favorite | `{ "type": "favorite", "isFavorite": true }` |
| Visibility | `{ "type": "visibility", "visibility": "private" }` |
| Remove | `{ "type": "remove" }` |

`addCollectionIds` and `removeCollectionIds` each accept at most 1,000 ids. A collection that does
not exist or belongs to another user returns `403` and nothing changes. Collections belong to the
owner; entries are appended after the collection's last entry and existing members keep their
position. Bulk collection changes never change an entry's status.

Example:

```json
{
  "entryIds": [
    "9f0d2c1e-0000-4000-8000-000000000001",
    "9f0d2c1e-0000-4000-8000-000000000002",
    "9f0d2c1e-0000-4000-8000-000000000003"
  ],
  "action": { "type": "status", "status": "finished" }
}
```

```json
{ "changed": 3 }
```

Selecting by filters instead of ids, for "select all" on the current filters:

```json
{
  "filters": { "status": ["planned"], "playtimeMaxSeconds": 36000 },
  "action": { "type": "favorite", "isFavorite": true }
}
```

```json
{ "changed": 248 }
```

`changed` counts only entries the request actually modified: status entries whose status differed,
favorite entries whose flag differed, visibility entries whose level differed, collection entries
whose membership changed (counted once per entry), and every removed entry. Foreign ids and no-op
entries are not counted.

Status writes the status dates for the requested status (for example `finished` sets `finishedAt` to
now) and records a status history row only for changed entries. It ignores collection default
statuses. The request schedules one achievement check per metric and one guild evaluation; it does
not create feed activities or award XP. Removal cleans up reviews, activities and statistics like an
individual delete.

Status codes: `200` success; `400` ids+filters together, neither selector, more than 1,000 ids, more
than 5,000 selected, or an invalid action; `401` anonymous; `403` foreign collection; `404` the
caller has no library row.

## Collection full reorder

`PUT /v1/collections-entries/ordering/{collectionId}`, session required.

```json
{
  "entryIds": [
    "9f0d2c1e-0000-4000-8000-000000000003",
    "9f0d2c1e-0000-4000-8000-000000000001",
    "9f0d2c1e-0000-4000-8000-000000000002"
  ]
}
```

`entryIds` must contain every current entry of the collection exactly once, in the wanted order, at
most 5,000 ids. Success is `200` with an empty body. Read the new order back with the collection
listing and `orderBy[userCustom]=ASC`.

Status codes: `200`; `400` invalid body or more than 5,000 ids; `401` anonymous; `403` another
user's collection; `404` missing collection; `409` the list is missing an entry, has an extra entry
or duplicates one (the stored order is unchanged).

The existing single-move `PATCH /v1/collections-entries/ordering` stays as it is.

## Saved views

All routes require a session and are always scoped to the caller. Another user's view id returns
`404`. Maximum 50 views per user; creating the 51st returns `400`.

A view:

```json
{
  "id": "a0000000-0000-4000-8000-000000000001",
  "libraryUserId": "u0000000-0000-4000-8000-000000000001",
  "name": "PC · 10 h ou mais",
  "query": "platforms=6&playtimeMinSeconds=36000&layout=table",
  "showInSidebar": true,
  "isDefault": false,
  "position": 0,
  "createdAt": "2026-12-05T12:00:00.000Z",
  "updatedAt": "2026-12-05T12:00:00.000Z"
}
```

`name` is 1–80 characters. `query` is at most 2,048 characters (empty allowed), stored verbatim and
never interpreted by the server; the client owns the URL schema and must tolerate obsolete
parameters. When the URL schema drops a parameter, old saved views may still contain it: strip
unknown parameters and keep at most one `orderBy` key when replaying a saved view, or the listing
will return `400`.

### `GET /v1/libraries/views`

Returns the caller's views in `position` order (`200`, array, `[]` when none).

### `POST /v1/libraries/views`

```json
{
  "name": "Backlog < 10 h",
  "query": "status=planned&playtimeMaxSeconds=36000&layout=grid",
  "showInSidebar": true,
  "isDefault": false
}
```

`201` with the created view, positioned last. `400` for validation (name 1–80, query ≤ 2,048) or the
50-view limit; `401` anonymous.

### `PATCH /v1/libraries/views/{id}`

```json
{ "name": "Para o Steam Deck", "isDefault": true }
```

Send any of `name`, `query`, `showInSidebar`, `isDefault`. Omitted fields stay unchanged. `200` with
the updated view. `400` validation; `404` missing or another user's view. Setting `isDefault: true`
clears the flag on the previous default in the same transaction, so at most one view is default.

### `DELETE /v1/libraries/views/{id}`

`204` with an empty body. `404` missing or another user's view.

### `PUT /v1/libraries/views/order`

```json
{
  "viewIds": [
    "a0000000-0000-4000-8000-000000000003",
    "a0000000-0000-4000-8000-000000000001",
    "a0000000-0000-4000-8000-000000000002"
  ]
}
```

Must contain every view of the caller exactly once, at most 50 unique UUIDs. `204` with an empty
body. `400` invalid body or more than 50 ids; `409` the list is not exactly the caller's current
view set (nothing changes).

## Changed existing routes

### `POST /v1/collections-entries`

The entry body now accepts optional `startedAt` (ISO date-time or `null`), applied like `finishedAt`:

```json
{
  "collectionIds": ["c0000000-0000-4000-8000-000000000001"],
  "gameId": 1029,
  "platformIds": [6],
  "status": "finished",
  "startedAt": "2022-02-02T00:00:00.000Z",
  "finishedAt": "2024-05-06T00:00:00.000Z"
}
```

When sent, `startedAt` is stored like `finishedAt`. When omitted, the stored date (or the date
inferred from the status) applies. An inferred status date still wins when the status change defines
that date (for example `playing` sets `startedAt` to now). Sending it alongside a `finished` status
does not change the status or `finishedAt`. Response is the saved entry (`201`); invalid body `400`;
foreign collection `403`; anonymous `401`.

### `DELETE /v1/collections-entries/{id}`

The owner can now remove an entry whether or not it belongs to a collection. `204` with an empty
body; `404` for a missing entry or another user's entry. Removing an entry also removes its review
and activities and deactivates their statistics.

## Client work

Client work is a separate change in `game-node-clients`. In that change:

1. Copy `server_swagger.json` into `packages/wrapper/input/server_swagger.json` and run
   `pnpm wrapper:generate`.
2. Audit every listing call site. The existing listing functions gained many optional parameters,
   and `CollectionEntriesPaginatedResponseDto.data` is now `CollectionEntryListItemDto[]` with
   `rating` and `playtimeSeconds` and a trimmed `game`. Prefer passing the request object rather than
   positional arguments, and update query mocks.
3. Add the filter/sort/group UI against these endpoints, including the summary, bulk, full reorder
   and saved views calls.
4. Replace the Figma copy "ou o informado por você" with synced-only wording for playtime.
5. Verify no client reads `game.summary`, `game.storyline`, `game.url` or `game.checksum` from a
   listed entry; the design's 2026-12-04 check found none.

Out of scope on the server: server-side grouped listing, manually entered playtime, display
preferences and table column configuration.
