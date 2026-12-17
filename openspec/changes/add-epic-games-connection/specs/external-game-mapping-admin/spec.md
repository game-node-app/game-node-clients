# Spec Delta

## Purpose

Gives moderators and admins the tools to maintain GameNode-owned external game mappings in the admin app: identifying and resolving unmapped external games with curated mappings. The Epic namespace bulk fill action was removed because the server does not expose `POST /v1/game/external/fill/epic`.

## ADDED Requirements

### Requirement: Unmapped entries identify their source
The unmapped external games table SHALL name every category the server can return, including `1001` as "Epic Games Namespace". Each row's visit action SHALL open a page where a moderator can identify the external game: SteamDB for Steam, and an Epic catalog lookup by namespace for Epic Games Namespace. For categories without a lookup, the action SHALL be disabled instead of showing an alert.

#### Scenario: Epic namespace row
- **WHEN** the unmapped table contains an entry with category `1001` and source ID `9773aa1aa54f4f7b80e44bef04986cea`
- **THEN** its source reads "Epic Games Namespace" and its visit action opens the Epic catalog lookup for that namespace in a new tab

#### Scenario: Category without a lookup
- **WHEN** an entry's category has no known lookup page
- **THEN** its visit action is disabled

### Requirement: Matching an unmapped entry
The table's "Match" action SHALL let a moderator pick a catalog game, review a prefilled and editable source URL, and submit `POST /v1/game/external` with the entry's source ID and category. On success, the entry SHALL leave the active list. On HTTP 409, the admin SHALL explain that IGDB already maps this ID and leave the entry in place.

#### Scenario: Curated match
- **WHEN** a moderator matches an Epic namespace entry to a game and confirms
- **THEN** the mapping is submitted with category `1001`, a success notification shows, and the entry disappears from the table after refetch

#### Scenario: IGDB already maps the ID
- **WHEN** the server responds HTTP 409
- **THEN** the dialog shows that IGDB already maps this source ID and nothing else changes

#### Scenario: Invalid source URL
- **WHEN** the source URL field is empty or not a valid URL
- **THEN** submission is blocked with an inline error

## REMOVED Requirements

### Requirement: Starting the Epic namespace bulk fill
**Reason**: `POST /v1/game/external/fill/epic` does not exist on the server; the admin Epic namespace fill panel and capability were removed from the clients.
**Migration**: None. Admins resolve unmapped external games through the table's Match action; no bulk fill action is offered.
