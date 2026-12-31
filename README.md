# Late Na Ko!

A very hard trap platformer for one laptop. Players pay, get 3 lives, and win a prize if they reach the classroom door. A level has 8 screens. Dying costs a life and restarts the screen the player died on.

**Before you charge anyone:** paying to play for a cash prize may count as gambling under Philippine law, even for small amounts. Check with your barangay, city hall or school first.

## Start the game

1. Open Laragon and click **Start All**.
2. Plug in the controller.
3. Open `http://localhost/Game/` in Edge or Chrome and press any controller button once.

No internet is needed.

## Operator keys

| Key | What it does |
|---|---|
| F8 | Start a ₱5 run (collect the money first) |
| F9 | Start a ₱10 run |
| F7 | Clear the result screen (pay the prize first) |
| F2 | Open the operator page |

Keep the laptop keyboard away from players. The start keys work for anyone who can reach them.

## Player controls

| | Controller | Keyboard |
|---|---|---|
| Move | Left stick or d-pad | Arrows, or A and D |
| Jump | A or B (hold for a higher jump) | Space, W or Up |

On generic USB controllers, any of the four face buttons jumps. Try your controller before opening: brands differ.

## Prizes

| Lives left | Paid ₱5 | Paid ₱10 |
|---|---|---|
| 3 | ₱20 | ₱40 |
| 2 | ₱10 | ₱20 |
| 1 | ₱5 | ₱10 |
| 0 | ₱0 | ₱0 |

To change them, edit `PRIZES` in `src/config.js`.

## Operator page

The first time you press F2, F8 or F9, you choose a PIN. Do this before players arrive. The page shows games, money in, money paid out and win rate.

- **Difficulty** applies to the next run, never the current one.
- **Void current run** ends the run and leaves it out of the totals. Use it when you refund a player.
- **Last runs** shows the latest five results, so you can check a prize if you cleared the screen too early.
- **Refreshes** counts how often the page was reloaded during a run. Reloading restarts the current screen without costing a life, so a high number may mean someone was dodging deaths.
- **Export CSV** saves every run to a spreadsheet file.

You lose money if the average prize is more than the average payment. Play-test for free first and watch the win rate.

## If something goes wrong

- **Controller unplugged:** the game pauses. Plug it back in, press a button, then press jump.
- **Page refreshed or laptop restarted:** the run continues from the screen the player had reached, with the same lives and traps.
- **"Already open in another tab":** close the other copy. This one then starts by itself.
- **Forgot the PIN:** press F12, open **Console**, paste this and press Enter, then refresh. It keeps your records.

  ```js
  s = JSON.parse(localStorage['trap-platformer.v1']); s.settings.pin = null; localStorage['trap-platformer.v1'] = JSON.stringify(s)
  ```

Records live in this browser only. Export them before clearing browsing data or changing browsers. The PIN keeps curious players out; it is not strong security.

## Change the student's uniform

Edit the colours under `UNIFORM` in `src/theme.js`, then refresh.

## For developers

Run `npm test` (needs Node 20 or newer, nothing to install). The tests prove every trap version can be beaten. After editing a level, `node tools/report.js 1` shows solver results for level 1.
