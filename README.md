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
| F8 | Start a ₱5 game (collect the money first) |
| F9 | Start a ₱10 game |
| F7 | Clear the result screen (pay the prize first) |
| F2 | Open the dashboard |

After F8 or F9, the player enters a name of up to 12 letters, with the controller or the keyboard. The game starts, and is recorded, only when the name is confirmed.

- **Wrong key?** Press the other one while the name screen is open. The letters stay.
- **Player changed their mind?** Press F7 or Esc on the name screen. Nothing is recorded.

Keep the laptop keyboard away from players. The start keys work for anyone who can reach them.

## Player controls

| | Controller | Keyboard |
|---|---|---|
| Move | Left stick or d-pad | Arrows, or A and D |
| Jump | A or B (hold for a higher jump) | Space, W or Up |
| Name screen | Stick or d-pad to choose, A to press, B to delete, Start when done | Type, then Enter |

On generic USB controllers, any of the four face buttons jumps. Try your controller before opening: brands differ.

## Prizes

| Lives left | Paid ₱5 | Paid ₱10 |
|---|---|---|
| 3 | ₱20 | ₱40 |
| 2 | ₱10 | ₱20 |
| 1 | ₱5 | ₱10 |
| 0 | ₱0 | ₱0 |

To change them, edit `PRIZES` in `src/config.js`.

## Leaderboard

Players are ranked for the day. Those who reached the classroom come first, by lives left and then by fastest time. Everyone else follows, by the screen they reached and then by time. Pauses do not count. Each name appears once, with its best game, and ₱5 and ₱10 games are ranked together.

Two players who type the same name share one place, so ask for a nickname or an initial if a name is common.

**To post it after the day:**

1. Press F2 and enter the PIN.
2. Check the names. **Rename** fixes a spelling. **Hide** takes a name off that day's leaderboard and picture, even if someone plays under it again.
3. Click **Save picture to post**. The top 10 is saved to your Downloads folder as a tall picture sized for Facebook. It shows no money.

Use the arrows or the date box at the top to get the picture for an earlier day.

## Dashboard

The first time you press F2, F8 or F9, you choose a PIN. Do this before players arrive. The dashboard opens on today.

- **Money in, money paid out, profit, games and win rate** for the day, with the all-time figure under each. A warning appears when the day's prizes cost more than you collected.
- **How games ended, games by hour, and where players lose lives most.**
- **Every game** lists the name, payment, result, time and prize, so you can check a prize if you cleared the screen too early.
- **Refreshes** counts how often the page was reloaded during a game. Reloading restarts the current screen without costing a life, so a high number may mean someone was dodging deaths.
- **Void this game** ends the current game and leaves it out of the totals. Use it when you refund a player.
- **Difficulty** applies to the next game, never the current one.
- **Export CSV** saves every game from every day to a spreadsheet file.

Games recorded before names were added count in the money totals but are not ranked.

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
