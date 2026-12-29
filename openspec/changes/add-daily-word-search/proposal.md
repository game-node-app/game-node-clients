## Why

Players asked for a word search in GameNode Daily, as a full mode: points, resolution time, ranking.

## What Changes

- A fifth Daily mode, `word-search`: game titles of one genre hidden in a board drawn and checked by the server, one per difficulty each day. The player picks one before starting.
  - Easy: 7x7, 5 words, across and down. Medium: 8x8, 6 words in every direction, exactly 3 of them backwards, and the last 3 of the list shown only by length. Across, down and diagonal words take turns, and medium and hard fill the rest mostly with the words' own letters. Hard: 8x8, 6 words in any direction, listed only by length. 8x8 is the largest grid that stays legible on a phone.
- `POST /v1/daily/puzzles/:id/word-search` reads, starts and records a play. The server's clock times signed-in players; guests keep their found words on the device and import them on sign-in (unranked).
- Points by time: ≤1:00 = 6, ≤1:30 = 5, ≤2:00 = 4, ≤3:00 = 3, ≤5:00 = 2, slower = 1, unfinished = 0; medium takes 1 point off and easy 2, never below 1. It counts in the ranking and streaks, has archive, stats and sharing, and no practice.
- The all-modes completion bonus requires it from `DAILY_WORD_SEARCH_SINCE` on, so earlier days keep their bonus.

## Server rollout

Run the `AddDailyWordSearch` migration and set `DAILY_WORD_SEARCH_SINCE` to the day after the release.

## Known limit

The board's words are listed to the player, and a guest can see the board before signing in to start the clock.
