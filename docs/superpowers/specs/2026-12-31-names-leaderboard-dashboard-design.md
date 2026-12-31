# Names, Leaderboard and Dashboard: Design

Status: approved in conversation, 2026-12-31. Items marked (call) are the builder's choices.

## Intent
The owner runs the booth for a day, wants to see how it is doing, and wants a ranking of the day's players to post online afterwards.

## Player name
- After F8 or F9 a name screen opens. The player picks letters with the controller, or the operator types. 1 to 12 characters.
- The run is recorded only when the name is confirmed. Esc or F7 cancels. F8/F9 again switches the stake.
- (call) Names are upper case; letters, digits, space, hyphen and full stop; they start with a letter or digit.

## Ranking
- Finishers first: most lives left, then fastest time. Pauses and death animations do not count as time.
- Everyone else: furthest screen, then fastest time.
- One line per name, best run of the day. Both stakes are ranked together. Voided, unnamed and hidden runs are not ranked.

## Leaderboard picture
- 1080 x 1350 PNG with the day's top 10: rank, name, lives as hearts and time, or the screen reached. No money.
- The operator can rename or hide a name for that day before saving it.

## Dashboard (F2, PIN)
- Day picker. Money in, paid out, profit, games, win rate for the day, with all-time figures alongside.
- Warning when prizes cost more than was collected.
- Runs by lives left, games by hour, deadliest screens, leaderboard, every run of the day.
- Difficulty, void, CSV export and damaged-record rescue stay.

## Constraints
- Offline, no dependencies, records stay in this browser. Records made before this change load, count as money, and are not ranked.

## Approaches
1. **Extend the saved session and compute everything from the ledger (picked, call).** One source of truth; old records keep working.
2. A PHP and MySQL back end on Laragon. Survives clearing the browser and allows a second screen, but adds a server and sync failures to a one-laptop booth.
3. A separate leaderboard file per day. Easy to export, but it can disagree with the money records.

## Build order
1. `name.js`, `leaderboard.js`, `stats.js`: pure functions. 2. Session, storage and game record name, time, level and deaths. 3. Name screen and controller menu input. 4. Dashboard and picture. 5. Browser check, README, review.

## Added after first use

- **Choosing a place:** after the name, the player picks Campus Walk, Chocolate Hills, Limestone Cave or "Surprise me". The seed still picks the traps, so a chosen place differs from game to game. The place is saved with the run and survives a refresh. All places share one leaderboard: a perfect run takes about as long in each (35 to 39 seconds at the fastest).
- **Dashboard in four pages:** Overview, Leaderboard, Every game and Settings, with a menu on the left. Overview leads with the money kept that day.
- **Pages of 10** on the leaderboard and the list of games. The picture always shows the top 10.
- **Jump fix:** rounding cut jumps in half at some heights, mostly on raised blocks in Chocolate Hills. A head bump is now detected from the position the jump aimed for.
