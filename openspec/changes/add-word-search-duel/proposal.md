## Why

Word search is solitary. A live duel lets two players compete on the same board and use powers against each other.

## What Changes

### Invite and start
- A signed-in player shares an invite link. It works on the web and in the app. Inviting from the follower list comes later.
- An invite expires after 5 minutes. A player has at most one pending invite and one running duel.
- The match starts, after a 3 s countdown, only when both players confirm "ready". Either may cancel before that.

### Match
- A board drawn for the duel only, never the daily one: 8x8, 6 words, 3 listed by length, 3 backwards.
- Both start from the same board; powers change only the target's copy.
- The first to find all 6 words wins. At 5 minutes the player with more words wins; if tied, whoever reached that count first; otherwise a draw.

### Word difficulty
The board always holds two words of each level:

| Level | How the word is placed |
| --- | --- |
| Easy | Listed, across or down, forwards |
| Medium | Across or down, either listed by length or backwards |
| Hard | Diagonal, backwards and listed by length |

### Host options
The host picks a difficulty (which directions and how many hidden names) and a grid of 8 (6 words, 5 min), 10 (8 words, 6 min) or 12 (9 words, 7 min). No axis takes more than its share of the words and parallel words never touch.

### Powers
Each word found draws one card from the deck of its level, except the sixth, which ends the match.

Each match deals 3 cards per level out of the pools below, so matches differ.

| Level | Pool | Effect |
| --- | --- | --- |
| Easy | Fog (2) | Hides a quarter of the opponent's grid for 5 s |
| Easy | Hint (1) | Shows the first letter of one of your own words |
| Easy | Antidote (1) | Removes the effect on you, keeping the immunity |
| Medium | Freeze (1) | Blocks the opponent's selection for 3 s |
| Medium | Blank list (1) | Hides the names on the opponent's list for 10 s |
| Medium | Shield (1) | Cancels the next power received |
| Medium | Compass (1) | Lights the first cell of one of your missing words |
| Medium | Spin (1) | Turns the opponent's grid upside down for 8 s |
| Hard | Shuffle, the joker (1) | Moves the opponent's remaining words, after a 1 s warning |
| Hard | Freeze (1) | As above |
| Hard | Blank list (1) | As above |
| Hard | Mirror (1) | Sends the next attack back; not together with a shield |
| Hard | Spin (1) | As above |

### Draw rules
- Cards are drawn without replacement, so a player can never get two jokers.
- Both players get the same order in each deck, so luck is even.
- The same power never comes twice in a row.
- A player 2 or more words behind draws from the deck one level up.

### Use rules
- At most 2 powers held; with a full hand, the player discards one of the three.
- 8 s between two uses by the same player.
- Only one effect on a target at a time, and 5 s of immunity after it ends.

### Leaving
- A player away for 4 s shows the opponent a 10 s walkover countdown; not back by then, they lose. Leaving the screen warns the player too. Quitting loses at once.

### Authority and scope
- The server draws the board and the deck, validates words and refuses selections during a freeze.
- First version syncs by polling every second. Unranked: no points, no streaks, no matchmaking.

## Capabilities

### New Capabilities
- `word-search-duel`: invites, live match and powers.

## Impact

- Server: match, invite and power state; endpoints; board relocation for shuffle.
- Web and mobile: invite, lobby, match and result screens; en and pt-BR strings.
