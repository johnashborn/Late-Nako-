# Late Na Ko!

A very hard trap platformer for one laptop. Players pay, get 3 lives, and win a prize if they reach the classroom door. There are three places, Campus Walk, Chocolate Hills and Limestone Cave, with 8 screens each. Dying costs a life and restarts the screen the player died on.

**Before you charge anyone:** paying to play for a cash prize may count as gambling under Philippine law, even for small amounts. Check with your barangay, city hall or school first.

## Start the game

1. Plug in the controller.
2. Double-click **Late Na Ko.exe**. The game fills the screen.
3. Press any controller button once.

To close the game, press **Alt+F4**. No internet and no Laragon is needed, only Microsoft Edge, which is part of Windows 11.

**No Late Na Ko.exe yet, or you changed the game?** Close the game and double-click **Build app.cmd**. It packs the current files into a new `Late Na Ko.exe` and keeps your records. You can move the program anywhere, such as the desktop, or copy it to another Windows laptop. Records do not move with it.

Windows or an antivirus may warn about the program on another laptop, because it is homemade and not signed. Build it on that laptop from the project folder if it is blocked.

## Operator keys

| Key | What it does |
|---|---|
| F8 | Start a ₱5 game (collect the money first) |
| F9 | Start a ₱10 game |
| F7 | Clear the result screen (pay the prize first) |
| F2 | Open the dashboard |

After F8 or F9, the player enters a name of up to 12 letters, then picks a place or **Surprise me**, with the controller or the keyboard. The game starts, and is recorded, only when the place is confirmed. The traps change from game to game in every place.

Every game opens with a 9-second scene: the student wakes up late, runs down the street and arrives at the chosen place, where the game begins. Jump skips it, and the clock starts after it.

A player who reaches the door gets a 10-second scene too: the student arrives at 8:05, the teacher scolds them, and then the prize appears. The win is saved before the scene starts, so skipping it with jump, refreshing or losing power never costs a prize.

- **Wrong key?** Press the other one while the name or place screen is open. The name stays.
- **Player changed their mind?** Press F7 or Esc on the name or place screen. Nothing is recorded.

Keep the laptop keyboard away from players. The start keys work for anyone who can reach them.

## Player controls

| | Controller | Keyboard |
|---|---|---|
| Move | Left stick or d-pad | Arrows, or A and D |
| Jump | A or B (hold for a higher jump) | Space, W or Up |
| Name screen | Stick or d-pad to choose, A to press, B to delete, Start when done | Type, then Enter |
| Place screen | Stick or d-pad to choose, A to start, B to change the name | Arrows, then Enter. Backspace to change the name |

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

Players are ranked for the day. Those who reached the classroom come first, by lives left and then by fastest time. Everyone else follows, by the screen they reached and then by time. Pauses do not count. Each name appears once, with its best game. All three places, all difficulties, and ₱5 and ₱10 games, are ranked together.

Two players who type the same name share one place, so ask for a nickname or an initial if a name is common.

**To post it after the day:**

1. Press F2, enter the PIN and open **Leaderboard**.
2. Check the names. There are 10 on a page; **Next** shows more. **Rename** fixes a spelling. **Hide** takes a name off that day's leaderboard and picture, even if someone plays under it again.
3. Click **Save picture to post**. The top 10 is saved to your Downloads folder as a tall picture sized for Facebook. It shows no money.

Use the arrows or the date box at the top to get the picture for an earlier day.

## Dashboard

The first time you press F2, F8 or F9, you choose a PIN. Do this before players arrive. The dashboard opens on today. The menu on the left has four pages.

**Overview** shows how much you kept that day, next to the totals for all days. A warning appears when prizes cost more than you collected. Below are how games ended, the busiest hours, and the screens where players lose the most lives. While someone is playing, **Void this game** ends that game and leaves it out of the totals. Use it when you refund a player.

**Leaderboard** is described above.

**Every game** lists each game with its name, place, payment, result, time and prize, newest first, so you can check a prize if you cleared the screen too early. **Refreshes** counts how often the page was reloaded during a game. Reloading restarts the current screen without costing a life, so a high number may mean someone was dodging deaths.

**Settings** has the difficulty, which applies to the next game and never the current one, a switch for the music, and **Export CSV**, which saves every game from every day to a spreadsheet file.

Games recorded before names were added count in the money totals but are not ranked.

You lose money if the average prize is more than the average payment. Play-test for free first and watch the win rate.

## Difficulty

| Setting | What players face |
|---|---|
| Normal | Easy and medium traps |
| Hard | Medium and hard traps |
| Extreme | Its own 8 screens in each place, with everything below |

Extreme adds:

- **Birds** (bats in the cave) that dive at the student. The spot they will hit is marked half a second before.
- **Boulders** that roll in. A sign at the edge of the screen says where from.
- **Gravity fields.** Blue makes jumps float, purple makes the student heavy, green pushes upwards.
- **Swinging bells** and **rulers that vanish**, then come back.

Birds attack at different moments on every life, so a route cannot simply be memorised. While Extreme is on, the title screen says so, and prizes stay the same. Very few people will win on their first try. Play it for free first and decide if it suits your players.

## If something goes wrong

- **Controller unplugged:** the game pauses. Plug it back in, press a button, then press jump.
- **Page refreshed or laptop restarted:** the run continues from the screen the player had reached, with the same lives and traps.
- **"Another program is using the address this game needs":** restart the laptop, then open the game again.
- **"Already open in another tab":** close the other copy. This one then starts by itself.
- **No sound yet:** browsers stay silent until a key on the laptop is pressed. F8 or F9 is enough.
- **The game looks slow or jerky:** close other games and browser windows. They share the laptop's graphics chip.
- **Forgot the PIN:** press F12, open **Console**, paste this and press Enter, then refresh. It keeps your records.

  ```js
  s = JSON.parse(localStorage['trap-platformer.v1']); s.settings.pin = null; localStorage['trap-platformer.v1'] = JSON.stringify(s)
  ```

The app keeps its records on this laptop, in the folder `%LOCALAPPDATA%\Late Na Ko`. Deleting that folder deletes them. They are separate from your normal browser: clearing its browsing data does not touch them, and games recorded in a browser do not appear in the app. Export the records now and then as a backup. The PIN keeps curious players out; it is not strong security.

## Change the student's uniform

Edit the colours under `UNIFORM` in `src/theme.js`, then double-click **Build app.cmd**.

## For developers

While you change the code, it is quicker to play in a browser: start Laragon, open `http://localhost/Game/`, and refresh after each change. That copy has its own records.

The app is `tools/LateNaKo.cs`: a small program that carries `index.html` and `src`, serves them to this laptop only, and opens them in an Edge window that never signs in to an account. Its port number must stay the same, because Edge files the records under it. `tools/build-app.ps1` builds it with the compiler that comes with Windows.

Run `npm test` (needs Node 20 or newer, nothing to install). The tests prove every trap version can be beaten. After editing a level, `node tools/report.js 1` shows solver results for level 1. After editing an Extreme screen, run `node tools/prove.js`: it finds a new winning route for whatever changed, for a player who needs 3 pixels to spare, and the tests replay the saved routes.

The songs are plain data in `src/music.js`, and the opening scene is in `src/intro.js` (timing and what the student says) and `src/intro-scene.js` (pictures). The classroom scene is in `src/outro.js` and `src/outro-scene.js`, in the same way.
