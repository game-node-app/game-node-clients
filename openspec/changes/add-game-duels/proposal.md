## Why

Only the word search can be played against a friend. The other Daily modes are solo.

## What Changes

- A duel for Cover, Artwork, Keywords and Specs, with the same invite, ready, countdown, walkover and history as the word search duel. The word search duel does not change.
- Both players get the same games in the same order and each advances alone.
- Cover, Artwork and Keywords: 5 games, 6 attempts each, 5 minutes. Specs: 3 games, 10 attempts each, 10 minutes, with the daily's hint.
- Who solves more games wins; tied, whoever reached that count first; with none solved by either, a draw. The match ends early once the one behind can no longer overtake.
- A player sees the answer of each game they finish, and all of them once the match ends.
- Unranked, no powers. Games come from the practice pool, so reserved daily answers never show.
- The server draws the games, evaluates guesses and renders images; answers are not sent before their time.

## Capabilities

### New Capabilities

- `game-duel`: invites, live match and result for the guessing modes.

## Impact

- Server: `daily_duel` table (migration), `/v1/daily-duels` endpoints; the duel lifecycle is shared with the word search duel. Deploys before the clients.
- Web and mobile: `/daily/duel/games`, hub entry, en and pt-BR strings.
