# Trap Platformer: Design

Status: approved in conversation, 2026-12-31. Items marked (call) are the builder's choices, not the owner's.

## Intent
A ridiculously hard trap platformer, similar in spirit to Trap Adventure, played on one laptop with a controller. Players pay PHP 5 or 10 for 3 lives and win a prize based on lives left. Assumed setting: a booth where the owner handles the cash.

## Payouts
| Lives left at finish | PHP 5 | PHP 10 |
|---|---|---|
| 3 | 20 | 40 |
| 2 | 10 | 20 |
| 1 | 5 | 10 |
| 0 (game over) | 0 | 0 |

## Goals
- Full screen, no internet needed.
- Opens as an app, without starting Laragon (owner, 2026-12-31). (call) One small Windows program carries the game's files and shows them in an Edge window with its own records. Electron was passed over because it is over 100 MB. Edge must never sign in to the owner's account there, since it would copy passwords and history onto the booth's screen.
- One player at a time; controller, with keyboard as backup.
- Operator takes cash, then presses a hidden key for a PHP 5 or PHP 10 run. Players cannot start a run.
- One paid run is one level, about 60-90 seconds for a clean clear. A death costs a life and restarts the screen the player died on (owner, 2026-12-31; it used to restart the whole level).
- Traps: fake floors, pop-up spikes, falling ceilings, moving platforms, a finish door that runs away.
- Several levels. Trap layout varies between runs but is identical across the 3 lives of one run.
- Result screen shows lives left and prize, and stays until the operator clears it.
- PIN-protected operator page: games played, money in, money paid out, win rate, difficulty adjustment.
- Modern, smooth high-resolution graphics (owner, 2026-12-31; replaces retro pixel art) and original sounds.
- Every place has its own scenery, ground and movement, all drawn in code. Two rules keep the look fair: the ground is painted from the visible layout only, so it can never hint at a hidden trap, and no scenery is thin or pointed like a spike.
- Extreme difficulty (owner, 2026-12-31): extremely hard but beatable and fair, with diving birds, boulders, gravity fields, swinging bells and vanishing rulers. (call) It is a third setting with the same prizes, its own 8 screens per place in two versions each, and the title screen names it before anyone pays.
- Music (owner, 2026-12-31), written for this game and played by code, with an on/off switch: one song for the title and one per place, faster on Extreme.
- An opening scene of 5 to 10 seconds in which the student is late for school (owner, 2026-12-31). (call) It is 9 seconds, plays after the place is chosen, is not counted in the time, and jump skips it.
- The scene leads into the chosen place without a cut (owner, 2026-12-31). (call) It is one continuous shot from the bedroom down the street and through that place's own entrance; then the camera pulls back until the picture is the first screen.
- A closing scene when the player reaches the door: the student comes to class a little late and is scolded by the teacher (owner, 2026-12-31). (call) It is 10 seconds and jump skips it. The student blames the door for running away, but the door is back in its frame. The win is recorded before the scene, and the prize is shown after it, over the same classroom.
- The student says three short lines in Bisaya in speech bubbles, without a voice: the owner tried the laptop's computer voice and rejected it (2026-12-31).
- The main character looks like a Bohol Island State University student (owner). Uniform colours live in one theme file. (call) No official seal or logo, so a cash game does not appear endorsed by the school.

## Non-goals
Online play, digital payments, simultaneous multiplayer, player accounts.

## Anti-goals
- Rigging. Every generated variant must be beatable. Difficulty changes apply only to future runs, never mid-run, and never react to the stake or to how the player is doing.
- A layout that can be memorized for guaranteed wins.
- An Extreme hazard that hurts without warning. Birds mark their target 30 ticks ahead, boulders are announced at the edge of the screen, and rulers flicker before they vanish. Bird timing differs on each life but follows the run's seed, so it never depends on the player or the stake.
- Losing a paid run or the money records to a page refresh or controller disconnect.

## Constraints
- Windows laptop, Laragon available, project folder empty at start.
- Paying to play for cash may count as gambling in the Philippines. The owner has been told to check with local authorities before operating. Prize amounts stay in one config so they can be changed to tokens or prizes.

## Approaches
1. **Browser game, plain JavaScript and canvas (picked, call).** Runs offline, nothing to install, built-in controller support. We write our own small physics, which also makes exact trap timing and testing easier.
2. Browser game on a library such as Phaser. Faster start, but a large dependency for a small game and less exact control.
3. Desktop engine such as Godot. Strong tools, but needs an install and export step and does not fit the existing web folder.

## Builder's calls
- Fixed-timestep simulation, so a run plays the same regardless of screen refresh rate.
- Each run has a seed. The seed picks a level and one hand-authored variant per trap slot; an automated check proves each allowed combination can be cleared.
- Extreme screens are proven for a clumsy player: a saved route clears every version with every bird pattern while staying 3 px away from anything deadly.
- Controller disconnect pauses the run and shows a reconnect message.
- Records are kept in the browser's local storage, with an export button. The active run is saved too, so a refresh resumes with the same seed and lives on the screen reached.
- The PIN deters players; it is not strong security. The owner sets it on first launch.
- Fullscreen is started by the operator's key press, since browsers require one.
